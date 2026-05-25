import { DeptMetrics } from '../types';

/**
 * Check if terminal supports ANSI colors
 */
export function hasAnsiSupport(): boolean {
  return process.stdout.isTTY && process.env.TERM !== 'dumb';
}

/**
 * Render utilization indicator with color coding
 * Green: rho < 0.7, Yellow: 0.7 <= rho < 0.85, Red: rho >= 0.85
 */
export function renderUtilizationBar(rho: number): string {
  if (rho < 0) return '[INVALID]';
  if (rho >= 1) return '[\u{1FF00}] CRITICAL';

  const filled = Math.round(rho * 10);
  const empty = 10 - filled;

  let color: string;
  if (rho < 0.7) {
    color = '\x1b[32m'; // Green
  } else if (rho < 0.85) {
    color = '\x1b[33m'; // Yellow
  } else {
    color = '\x1b[31m'; // Red
  }

  const reset = '\x1b[0m';
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `[${color}${bar}${reset}] ${(rho * 100).toFixed(1)}%`;
}

/**
 * Render queue length with color coding
 * Green: Lq < 2, Yellow: 2 <= Lq < 4, Red: Lq >= 4
 */
export function renderQueueLength(Lq: number): string {
  if (Lq < 0) return 'N/A';

  let color: string;
  if (Lq < 2) {
    color = '\x1b[32m'; // Green
  } else if (Lq < 4) {
    color = '\x1b[33m'; // Yellow
  } else {
    color = '\x1b[31m'; // Red
  }

  const reset = '\x1b[0m';
  return `${color}${Lq.toFixed(2)}${reset}`;
}

/**
 * Render wait time in human readable format
 * Green: Wq < 300s (5min), Yellow: 300s <= Wq < 600s (10min), Red: Wq >= 600s (10min)
 */
export function renderWaitTime(Wq: number): string {
  if (Wq < 0) return 'N/A';

  let color: string;
  if (Wq < 300) {
    color = '\x1b[32m'; // Green - under 5 min
  } else if (Wq < 600) {
    color = '\x1b[33m'; // Yellow - 5-10 min
  } else {
    color = '\x1b[31m'; // Red - over 10 min
  }

  const reset = '\x1b[0m';
  const minutes = Math.floor(Wq / 60);
  const seconds = Math.floor(Wq % 60);

  if (minutes > 0) {
    return `${color}${minutes}m ${seconds}s${reset}`;
  }
  return `${color}${seconds}s${reset}`;
}

/**
 * Render department metrics row
 */
export function renderDeptRow(metrics: DeptMetrics): string {
  const { deptId, deptName, avgQueueLength, avgWaitTime, utilization } = metrics;

  // Truncate deptName if too long
  const displayName = deptName.length > 10 ? deptName.substring(0, 10) + '..' : deptName.padEnd(12);
  const displayId = deptId.substring(0, 8).padEnd(10);

  const queueDisplay = renderQueueLength(avgQueueLength).padStart(8);
  const waitDisplay = renderWaitTime(avgWaitTime).padStart(10);
  const utilDisplay = renderUtilizationBar(utilization).padStart(16);

  return `${displayId} ${displayName} Q:${queueDisplay} W:${waitDisplay} U:${utilDisplay}`;
}

/**
 * Render header row
 */
export function renderHeader(): string {
  const reset = '\x1b[0m';
  const bold = '\x1b[1m';
  return `${bold}${'DeptID'.padEnd(10)} ${'DeptName'.padEnd(12)} ${'Queue(Lq)'.padStart(12)} ${'Wait(Wq)'.padStart(12)} ${'Utilization'.padStart(20)}${reset}`;
}

/**
 * Render separator line
 */
export function renderSeparator(): string {
  return '─'.repeat(70);
}

/**
 * Render department matrix (all departments)
 */
export function renderDeptMatrix(depts: DeptMetrics[]): string {
  const lines: string[] = [];

  lines.push('\x1b[1m\x1b[36m==========================================\x1b[0m');
  lines.push('\x1b[1m\x1b[36m   护理交班排队态势 - Nursing Handoff Status\x1b[0m');
  lines.push('\x1b[1m\x1b[36m==========================================\x1b[0m');
  lines.push('');

  if (depts.length === 0) {
    lines.push('\x1b[33mNo department data available\x1b[0m');
    return lines.join('\n');
  }

  lines.push(renderHeader());
  lines.push(renderSeparator());

  // Sort by utilization (highest first)
  const sortedDepts = [...depts].sort((a, b) => b.utilization - a.utilization);

  for (const dept of sortedDepts) {
    lines.push(renderDeptRow(dept));
  }

  lines.push(renderSeparator());
  lines.push('');

  // Summary statistics
  const avgUtil = depts.reduce((sum, d) => sum + d.utilization, 0) / depts.length;
  const maxUtil = Math.max(...depts.map(d => d.utilization));
  const criticalDepts = depts.filter(d => d.utilization >= 0.85).length;

  lines.push(`\x1b[1mSummary:\x1b[0m Avg Utilization: ${(avgUtil * 100).toFixed(1)}%, Max: ${(maxUtil * 100).toFixed(1)}%, Critical: ${criticalDepts} depts`);

  return lines.join('\n');
}

/**
 * Render single department detail view
 */
export function renderDeptDetail(metrics: DeptMetrics): string {
  const lines: string[] = [];

  lines.push(`\x1b[1m\x1b[36m${'='.repeat(50)}\x1b[0m`);
  lines.push(`\x1b[1m\x1b[36m Department: ${metrics.deptName} (${metrics.deptId})\x1b[0m`);
  lines.push(`\x1b[1m\x1b[36m${'='.repeat(50)}\x1b[0m`);
  lines.push('');

  lines.push(`  Average Queue Length (Lq):  ${renderQueueLength(metrics.avgQueueLength)}`);
  lines.push(`  Average Wait Time (Wq):     ${renderWaitTime(metrics.avgWaitTime)}`);
  lines.push(`  Utilization (ρ):            ${renderUtilizationBar(metrics.utilization)}`);
  lines.push('');
  lines.push(`  Arrival Rate (λ):           ${(metrics.arrivalRate * 3600).toFixed(2)} per hour`);
  lines.push(`  Service Rate (μ):            ${(metrics.serviceRate * 3600).toFixed(2)} per hour`);
  lines.push(`  Nurse Count (c):             ${metrics.nurseCount}`);
  lines.push(`  Busy Probability (P0):       ${(metrics.busyProbability * 100).toFixed(2)}%`);
  lines.push('');

  // Risk assessment
  let risk: string;
  let riskColor: string;
  if (metrics.utilization >= 0.85) {
    risk = 'HIGH RISK - Immediate attention required';
    riskColor = '\x1b[31m'; // Red
  } else if (metrics.utilization >= 0.7) {
    risk = 'MODERATE RISK - Monitor closely';
    riskColor = '\x1b[33m'; // Yellow
  } else {
    risk = 'LOW RISK - Normal operation';
    riskColor = '\x1b[32m'; // Green
  }

  const reset = '\x1b[0m';
  lines.push(`  Risk Assessment:            ${riskColor}${risk}${reset}`);

  return lines.join('\n');
}