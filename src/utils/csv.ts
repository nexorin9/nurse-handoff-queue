import { DeptMetrics } from "../types";

/**
 * Converts DeptMetrics to a CSV header row
 */
export function getCsvHeader(): string {
  return "病区ID,病区名称,平均队长,平均等待时长(秒),护士利用率,系统繁忙概率,到达率(人/秒),服务率(人/秒),护士数量";
}

/**
 * Converts a single DeptMetrics object to a CSV row
 */
export function deptMetricsToCsvRow(metrics: DeptMetrics): string {
  return [
    escapeCsvField(metrics.deptId),
    escapeCsvField(metrics.deptName),
    metrics.avgQueueLength.toFixed(4),
    metrics.avgWaitTime.toFixed(4),
    metrics.utilization.toFixed(4),
    metrics.busyProbability.toFixed(4),
    metrics.arrivalRate.toFixed(6),
    metrics.serviceRate.toFixed(6),
    metrics.nurseCount,
  ].join(",");
}

/**
 * Converts an array of DeptMetrics to CSV content
 */
export function deptMetricsToCsv(metrics: DeptMetrics[]): string {
  const lines: string[] = [getCsvHeader()];
  for (const m of metrics) {
    lines.push(deptMetricsToCsvRow(m));
  }
  return lines.join("\n");
}

/**
 * Escapes a field for CSV (handles commas, quotes, newlines)
 */
function escapeCsvField(field: string | number): string {
  const str = String(field);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}