#!/usr/bin/env node
/**
 * Nurse Handoff Queue CLI
 * Orchestrates: Golang queue engine + ASCII TUI + WeCom push
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Default paths
const GOLANG_ENGINE = path.join(__dirname, 'queue-engine');
const DEFAULT_INPUT = path.join(__dirname, '..', 'data', 'sample-input.json');
const DEFAULT_PORT = 8080;
const GOLANG_ENGINE_URL = `http://127.0.0.1:${DEFAULT_PORT}`;

// CLI options
const opts = {
  input: null,
  tui: false,
  push: false,
  threshold: 0.85,
  dryRun: false,
  server: false,
  port: DEFAULT_PORT,
  format: 'text',
  output: null,
  deptId: null,
  exportCsv: false,
  printable: false,
};

function parseArgs() {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--input' && args[i + 1]) {
      opts.input = args[++i];
    } else if (arg === '--tui') {
      opts.tui = true;
    } else if (arg === '--push') {
      opts.push = true;
    } else if (arg === '--threshold' && args[i + 1]) {
      opts.threshold = parseFloat(args[++i]);
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--server') {
      opts.server = true;
    } else if (arg === '--port' && args[i + 1]) {
      opts.port = parseInt(args[++i], 10);
    } else if (arg === '--format' && args[i + 1]) {
      opts.format = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      opts.output = args[++i];
    } else if (arg === '--dept-id' && args[i + 1]) {
      opts.deptId = args[++i];
    } else if (arg === '--export-csv') {
      opts.exportCsv = true;
    } else if (arg === '--printable') {
      opts.printable = true;
    } else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    }
  }

  // Default input if not specified
  if (!opts.input) {
    opts.input = DEFAULT_INPUT;
  }

  return opts;
}

function printHelp() {
  console.log(`
Nurse Handoff Queue CLI

Usage: cli.js [options]

Options:
  --input <file>      Input JSON file (default: data/sample-input.json)
  --tui              Render ASCII TUI dashboard
  --push             Send WeCom alerts for critical departments
  --threshold <rho>  Utilization threshold for alerts (default: 0.85)
  --dry-run          Dry run mode (no real API calls)
  --server           Start as API server (connects to Golang engine)
  --port <port>      API server port (default: 8080)
  --format <fmt>     Output format: text, json (default: text)
  --output <file>    Output file (default: stdout)
  --dept-id <id>     Filter by department ID
  --export-csv       Export metrics as CSV file
  --printable        Output printable HTML report
  --help, -h         Show this help

Examples:
  cli.js --input data/sample-input.json --tui
  cli.js --tui --dept-id ICU
  cli.js --push --threshold 0.8 --dry-run
  `);
}

/**
 * Call Golang engine API to get metrics
 */
async function callGolangEngine(inputFile) {
  return new Promise((resolve, reject) => {
    const inputData = JSON.parse(fs.readFileSync(inputFile, 'utf-8'));

    // Check if input is already metrics (direct TUI mode)
    if (inputData.deptId || inputData.dept_id || (Array.isArray(inputData) && inputData[0] && (inputData[0].avgQueueLength !== undefined || inputData[0].Lq !== undefined))) {
      resolve(inputData);
      return;
    }

    // If input has depts or events, call the engine
    const proc = spawn(GOLANG_ENGINE, [
      '--input', inputFile,
      '--format', 'json',
    ]);

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code !== 0 && stderr) {
        console.error('Golang engine error:', stderr);
      }
      try {
        const metrics = JSON.parse(stdout);
        resolve(Array.isArray(metrics) ? metrics : [metrics]);
      } catch (e) {
        reject(new Error('Failed to parse Golang engine output'));
      }
    });
  });
}

/**
 * Normalize metrics from snake_case (Golang JSON) to camelCase (TypeScript)
 */
function normalizeMetrics(input) {
  return {
    deptId: input.deptId || input.dept_id || '',
    deptName: input.deptName || input.dept_name || '',
    avgQueueLength: input.avgQueueLength ?? input.avg_queue_length ?? input.Lq ?? 0,
    avgWaitTime: input.avgWaitTime ?? input.avg_wait_time ?? (input.Wq_minutes !== undefined ? input.Wq_minutes * 60 : (input.Wq ?? 0)),
    utilization: input.utilization ?? input.rho ?? 0,
    busyProbability: input.busyProbability ?? input.busy_probability ?? input.P0 ?? 0,
    arrivalRate: input.arrivalRate ?? input.arrival_rate ?? input.lambda ?? 0,
    serviceRate: input.serviceRate ?? input.service_rate ?? input.mu ?? 0,
    nurseCount: input.nurseCount ?? input.nurse_count ?? input.c ?? 1,
  };
}

/**
 * Run TUI using existing TUI module
 */
async function runTui(metrics) {
  const { renderConsole, renderHeadless, filterByDeptId } = require('../dist/tui');

  // Normalize metrics to camelCase before passing to TUI
  const metricsArray = Array.isArray(metrics) ? metrics.map(normalizeMetrics) : [normalizeMetrics];
  const displayMetrics = opts.deptId ? filterByDeptId(metricsArray, opts.deptId) : metricsArray;

  if (!process.stdout.isTTY || opts.deptId) {
    renderHeadless(displayMetrics, opts.deptId);
  } else {
    renderConsole(displayMetrics, opts.deptId);
  }
}

/**
 * Run push notifications using existing push module
 */
async function runPush(metrics) {
  process.env.WECOM_THRESHOLD_RHO = opts.threshold.toString();
  if (opts.dryRun) {
    process.env.WECOM_DRY_RUN = 'true';
  }

  const { initPushScheduler, checkAndPushAlerts } = require('../dist/push');
  const { initWeComWebhook } = require('../dist/push/wecom');

  // Normalize metrics to camelCase before passing to push module
  const metricsArray = Array.isArray(metrics) ? metrics.map(normalizeMetrics) : [normalizeMetrics];

  // Initialize webhook (dry-run if configured)
  initWeComWebhook(process.env.WECOM_WEBHOOK_URL || '', opts.threshold, opts.dryRun);

  // Check and push alerts
  const result = await checkAndPushAlerts(metricsArray, { dryRun: opts.dryRun });

  console.log(`Push complete: ${result.alerted} alerted, ${result.skipped} skipped`);
}

/**
 * Export metrics as CSV
 */
async function exportCsv(metrics) {
  const { deptMetricsToCsv } = require('../dist/utils/csv');

  // Normalize metrics to camelCase
  const metricsArray = Array.isArray(metrics) ? metrics.map(normalizeMetrics) : [normalizeMetrics];

  const csv = deptMetricsToCsv(metricsArray);

  if (opts.output) {
    fs.writeFileSync(opts.output, csv);
    console.log(`CSV exported to: ${opts.output}`);
  } else {
    console.log(csv);
  }
}

/**
 * Output printable HTML report
 */
async function outputPrintable(metrics) {
  const { generateReport } = require('../dist/utils/report');

  // Normalize metrics to camelCase
  const metricsArray = Array.isArray(metrics) ? metrics.map(normalizeMetrics) : [normalizeMetrics];

  const html = generateReport(metricsArray);

  if (opts.output) {
    fs.writeFileSync(opts.output, html);
    console.log(`Printable report exported to: ${opts.output}`);
  } else {
    console.log(html);
  }
}

/**
 * Main CLI entry
 */
async function main() {
  parseArgs();

  // Global error handling
  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err.message);
    logger.error('Uncaught exception', { error: err.message, stack: err.stack });
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason);
    logger.error('Unhandled rejection', { reason: String(reason) });
    process.exit(1);
  });

  if (opts.server) {
    console.log('Starting API server...');
    const { startServer } = require('../dist/api/server');
    startServer(opts.port);
    return;
  }

  // Validate input file exists
  if (!fs.existsSync(opts.input)) {
    console.error(`Input file not found: ${opts.input}`);
    process.exit(1);
  }

  console.log(`Reading input: ${opts.input}`);

  try {
    // Get metrics (from Golang engine or pre-computed JSON)
    const metrics = await callGolangEngine(opts.input);
    const metricsArray = Array.isArray(metrics) ? metrics : [metrics];

    console.log(`Loaded ${metricsArray.length} department(s)`);

    // Output to file if specified
    if (opts.output) {
      const output = opts.format === 'json'
        ? JSON.stringify(metricsArray, null, 2)
        : metricsArray.map(m =>
          `${m.deptId}: Lq=${m.avgQueueLength?.toFixed(2) || m.Lq?.toFixed(2)}, Wq=${m.avgWaitTime?.toFixed(1) || m.Wq?.toFixed(1)}s, ρ=${((m.utilization || m.rho) * 100).toFixed(1)}%`
        ).join('\n');
      fs.writeFileSync(opts.output, output);
      console.log(`Output written to: ${opts.output}`);
    }

    // Render TUI if requested
    if (opts.tui) {
      await runTui(metricsArray);
    }

    // Run push if requested
    if (opts.push) {
      await runPush(metricsArray);
    }

    // Export CSV if requested
    if (opts.exportCsv) {
      await exportCsv(metricsArray);
    }

    // Output printable HTML report if requested
    if (opts.printable) {
      await outputPrintable(metricsArray);
    }

    // If neither TUI nor push nor exportCsv, just print summary
    if (!opts.tui && !opts.push && !opts.output) {
      console.log('\nMetrics summary:');
      for (const m of metricsArray) {
        const util = (m.utilization || m.rho || 0) * 100;
        const status = util >= 85 ? '🔴 CRITICAL' : util >= 70 ? '🟡 WARNING' : '🟢 OK';
        console.log(`  ${m.deptId} (${m.deptName}): ${status} - Lq=${(m.avgQueueLength || m.Lq || 0).toFixed(2)}, ρ=${util.toFixed(1)}%`);
      }
    }

  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

main();