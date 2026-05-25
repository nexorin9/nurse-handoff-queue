import * as fs from 'fs';
import { DeptMetrics } from '../types';

/**
 * Command line argument options
 */
export interface TuiOptions {
  inputFile?: string;
  deptId?: string;
  headless?: boolean;
}

/**
 * Parse command line arguments for TUI
 */
export function parseArgs(): TuiOptions {
  const args = process.argv.slice(2);
  const opts: TuiOptions = {
    headless: process.env.TERM === 'dumb' || !process.stdout.isTTY,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      opts.inputFile = args[i + 1];
      i++;
    } else if (args[i] === '--dept-id' && args[i + 1]) {
      opts.deptId = args[i + 1];
      i++;
    } else if (args[i] === '--headless') {
      opts.headless = true;
    }
  }

  return opts;
}

/**
 * Load metrics from JSON file
 */
export function loadMetrics(inputFile: string): DeptMetrics[] {
  const content = fs.readFileSync(inputFile, 'utf-8');
  const data = JSON.parse(content);

  if (Array.isArray(data)) {
    return data.map(normalizeMetrics);
  }

  // Single dept or wrapped object
  if (data.deptId || data.dept_id) {
    return [normalizeMetrics(data)];
  }

  if (data.metrics) {
    const metrics = Array.isArray(data.metrics) ? data.metrics : [data.metrics];
    return metrics.map(normalizeMetrics);
  }

  if (data.depts) {
    const depts = Array.isArray(data.depts) ? data.depts : [data.depts];
    return depts.map(normalizeMetrics);
  }

  throw new Error('Unknown JSON format');
}

/**
 * Normalize metrics from snake_case (Golang JSON) to camelCase (TypeScript)
 */
function normalizeMetrics(input: any): DeptMetrics {
  // Handle both snake_case and camelCase inputs
  const deptId = input.deptId || input.dept_id || '';
  const deptName = input.deptName || input.dept_name || '';

  return {
    deptId,
    deptName,
    avgQueueLength: input.avgQueueLength ?? input.avg_queue_length ?? input.Lq ?? 0,
    avgWaitTime: input.avgWaitTime ?? input.avg_wait_time ?? input.Wq ?? 0,
    utilization: input.utilization ?? input.utilization ?? input.rho ?? 0,
    busyProbability: input.busyProbability ?? input.busy_probability ?? input.P0 ?? 0,
    arrivalRate: input.arrivalRate ?? input.arrival_rate ?? input.lambda ?? 0,
    serviceRate: input.serviceRate ?? input.service_rate ?? input.mu ?? 0,
    nurseCount: input.nurseCount ?? input.nurse_count ?? input.c ?? 1,
  };
}

/**
 * Filter metrics by department ID
 */
export function filterByDeptId(metrics: DeptMetrics[], deptId: string): DeptMetrics[] {
  return metrics.filter(m => m.deptId === deptId);
}