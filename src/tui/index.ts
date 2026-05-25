import { DeptMetrics } from '../types';
import { renderDeptMatrix, renderDeptDetail, hasAnsiSupport } from './renderer';
import { parseArgs, loadMetrics, filterByDeptId } from './args';

/**
 * Render TUI in headless mode (plain text with optional ANSI)
 */
function renderHeadless(metrics: DeptMetrics[], deptId?: string): void {
  if (!hasAnsiSupport()) {
    // Plain text without ANSI codes
    console.log('==========================================');
    console.log('   护理交班排队态势 - Nursing Handoff Status');
    console.log('==========================================');
    console.log('');

    const displayMetrics = deptId ? filterByDeptId(metrics, deptId) : metrics;

    if (displayMetrics.length === 0) {
      console.log('No department data available');
      return;
    }

    console.log('DeptID     DeptName     Queue(Lq)   Wait(Wq)    Utilization');
    console.log('----------------------------------------------------------');

    for (const m of displayMetrics) {
      const util = (m.utilization * 100).toFixed(1);
      const queue = m.avgQueueLength.toFixed(2);
      const waitMin = Math.floor(m.avgWaitTime / 60);
      const waitSec = Math.floor(m.avgWaitTime % 60);
      const waitStr = waitMin > 0 ? `${waitMin}m ${waitSec}s` : `${waitSec}s`;

      console.log(
        `${m.deptId.substring(0, 8).padEnd(10)} ${m.deptName.substring(0, 10).padEnd(12)} ${queue.padStart(10)} ${waitStr.padStart(10)} ${util.padStart(14)}%`
      );
    }

    console.log('----------------------------------------------------------');

    // Summary
    const avgUtil = metrics.reduce((sum, d) => sum + d.utilization, 0) / metrics.length;
    const maxUtil = Math.max(...metrics.map(d => d.utilization));
    const critical = metrics.filter(d => d.utilization >= 0.85).length;
    console.log(`Summary: Avg: ${(avgUtil * 100).toFixed(1)}%, Max: ${(maxUtil * 100).toFixed(1)}%, Critical: ${critical}`);
    return;
  }

  // With ANSI colors
  if (deptId) {
    const filtered = filterByDeptId(metrics, deptId);
    if (filtered.length === 1) {
      console.log(renderDeptDetail(filtered[0]));
    } else {
      console.log(`Department ${deptId} not found`);
    }
  } else {
    console.log(renderDeptMatrix(metrics));
  }
}

/**
 * Simple console-based TUI renderer
 * Falls back to headless rendering in CI/non-TTY environments
 */
function renderConsole(metrics: DeptMetrics[], deptId?: string): void {
  const displayMetrics = deptId ? filterByDeptId(metrics, deptId) : metrics;

  if (displayMetrics.length === 0) {
    console.log('No department data available');
    return;
  }

  if (!process.stdout.isTTY) {
    renderHeadless(metrics, deptId);
    return;
  }

  // Console-based rendering with color coding
  console.log('\n\x1b[1m\x1b[36m==========================================\x1b[0m');
  console.log('\x1b[1m\x1b[36m   护理交班排队态势 - Nursing Handoff Status\x1b[0m');
  console.log('\x1b[1m\x1b[36m==========================================\x1b[0m\n');

  // Sort by utilization (highest first)
  const sortedDepts = [...displayMetrics].sort((a, b) => b.utilization - a.utilization);

  for (const dept of sortedDepts) {
    const utilColor =
      dept.utilization >= 0.85 ? '\x1b[31m' : dept.utilization >= 0.7 ? '\x1b[33m' : '\x1b[32m';
    const queueColor =
      dept.avgQueueLength >= 4 ? '\x1b[31m' : dept.avgQueueLength >= 2 ? '\x1b[33m' : '\x1b[32m';
    const waitMin = Math.floor(dept.avgWaitTime / 60);
    const waitSec = Math.floor(dept.avgWaitTime % 60);
    const waitColor =
      dept.avgWaitTime >= 600 ? '\x1b[31m' : dept.avgWaitTime >= 300 ? '\x1b[33m' : '\x1b[32m';

    console.log(
      `  \x1b[33m${dept.deptId.substring(0, 8).padEnd(10)}\x1b[0m ${dept.deptName.substring(0, 12).padEnd(14)} ` +
        `Q: ${queueColor}${dept.avgQueueLength.toFixed(2).padStart(8)}\x1b[0m ` +
        `W: ${waitColor}${waitMin}m ${waitSec}s\x1b[0m ` +
        `U: ${utilColor}${(dept.utilization * 100).toFixed(1).padStart(8)}%\x1b[0m`
    );
  }

  console.log('\n\x1b[36m──────────────────────────────────────────\x1b[0m');

  // Summary
  const avgUtil = metrics.reduce((sum, d) => sum + d.utilization, 0) / metrics.length;
  const maxUtil = Math.max(...metrics.map(d => d.utilization));
  const critical = metrics.filter(d => d.utilization >= 0.85).length;

  console.log(
    `  \x1b[1mSummary:\x1b[0m Avg: \x1b[36m${(avgUtil * 100).toFixed(1)}%\x1b[0m  Max: \x1b[36m${(maxUtil * 100).toFixed(1)}%\x1b[0m  Critical: \x1b[31m${critical}\x1b[0m depts`
  );

  // Legend
  console.log('\n\x1b[90mLegend: \x1b[32mGreen\x1b[0m=<70%  \x1b[33mYellow\x1b[0m=70-85%  \x1b[31mRed\x1b[0m=>85%\x1b[0m');
}

/**
 * Main TUI entry point
 */
function main(): void {
  const opts = parseArgs();

  if (!opts.inputFile) {
    console.error('Usage: tui --input <json-file> [--dept-id <id>] [--headless]');
    process.exit(1);
  }

  try {
    const metrics = loadMetrics(opts.inputFile);

    if (opts.headless) {
      renderHeadless(metrics, opts.deptId);
    } else {
      renderConsole(metrics, opts.deptId);
    }
  } catch (err) {
    console.error('Error:', err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { main, renderConsole, renderHeadless, parseArgs, loadMetrics, filterByDeptId };