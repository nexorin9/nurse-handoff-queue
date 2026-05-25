import React from 'react';
import { DeptMetrics } from '../../types';

interface DeptCardProps {
  metrics: DeptMetrics;
}

function DeptCard({ metrics }: DeptCardProps) {
  const deptId = metrics.deptId || metrics.dept_id || '';
  const deptName = metrics.deptName || metrics.dept_name || deptId;
  const rho = metrics.utilization ?? metrics.rho ?? 0;
  const Lq = metrics.avgQueueLength ?? metrics.avg_queue_length ?? metrics.Lq ?? 0;
  const WqMinutes = metrics.avgWaitTime
    ? metrics.avgWaitTime / 60
    : metrics.Wq_minutes ?? (metrics.Wq ? metrics.Wq / 60 : 0);

  const getUtilizationStatus = (utilization: number) => {
    if (utilization >= 0.85) return { color: 'bg-red-100 border-red-400', text: 'text-red-700', label: '严重' };
    if (utilization >= 0.70) return { color: 'bg-yellow-100 border-yellow-400', text: 'text-yellow-700', label: '警告' };
    return { color: 'bg-green-100 border-green-400', text: 'text-green-700', label: '正常' };
  };

  const status = getUtilizationStatus(rho);

  return (
    <div className={`border-2 rounded-lg p-4 ${status.color}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-lg">{deptName}</h3>
        <span className={`px-2 py-1 rounded text-sm font-medium ${status.text} ${status.color}`}>
          {status.label}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <span className="text-gray-600">利用率 (ρ):</span>
          <span className="font-medium">{(rho * 100).toFixed(1)}%</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-600">平均队长 (Lq):</span>
          <span className="font-medium">{Lq.toFixed(2)}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-600">平均等待时长:</span>
          <span className="font-medium">{WqMinutes.toFixed(1)} 分钟</span>
        </div>

        <div className="mt-3">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                rho >= 0.85 ? 'bg-red-500' : rho >= 0.70 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(rho * 100, 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeptCard;