import React from 'react';
import { DeptMetrics } from '../../types';
import { exportCsv, exportPrintable } from '../api/export';

interface ExportButtonProps {
  metrics: DeptMetrics[];
  disabled?: boolean;
}

export default function ExportButton({ metrics, disabled }: ExportButtonProps) {
  const handleCsvExport = async () => {
    try {
      await exportCsv(metrics);
    } catch (err) {
      console.error('CSV export failed:', err);
      alert('CSV 导出失败');
    }
  };

  const handlePrint = async () => {
    try {
      await exportPrintable(metrics);
    } catch (err) {
      console.error('Print export failed:', err);
      alert('打印报表导出失败');
    }
  };

  return (
    <div className="flex gap-2">
      <button
        onClick={handleCsvExport}
        disabled={disabled || metrics.length === 0}
        className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        导出 CSV
      </button>
      <button
        onClick={handlePrint}
        disabled={disabled || metrics.length === 0}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
        打印报表
      </button>
    </div>
  );
}