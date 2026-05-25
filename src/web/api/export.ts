import { DeptMetrics } from '../../types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

export async function exportCsv(metrics: DeptMetrics[]): Promise<void> {
  // Build URL with query param
  const url = `${API_BASE}/api/dept-metrics/csv?data=${encodeURIComponent(JSON.stringify(metrics))}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('CSV export failed');
  }

  // Download file
  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `dept-metrics-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
}

export async function exportPrintable(metrics: DeptMetrics[]): Promise<void> {
  const url = `${API_BASE}/api/dept-metrics/printable?data=${encodeURIComponent(JSON.stringify(metrics))}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Printable export failed');
  }

  const blob = await response.blob();
  const printUrl = URL.createObjectURL(blob);
  const w = window.open(printUrl, '_blank');
  if (w) {
    w.onload = () => {
      w.print();
    };
  }
  URL.revokeObjectURL(printUrl);
}