import React from 'react';
import { DeptMetrics } from '../../types';

interface QueueChartProps {
  metrics: DeptMetrics[];
}

function QueueChart({ metrics }: QueueChartProps) {
  if (!metrics.length) return null;

  const maxLq = Math.max(
    ...metrics.map((m) => m.avgQueueLength ?? m.avg_queue_length ?? m.Lq ?? 0)
  );

  const sortedMetrics = [...metrics].sort(
    (a, b) =>
      (b.avgQueueLength ?? b.avg_queue_length ?? b.Lq ?? 0) -
      (a.avgQueueLength ?? a.avg_queue_length ?? a.Lq ?? 0)
  );

  return (
    <div className="bg-white rounded-lg p-4 shadow">
      <h2 className="text-lg font-semibold mb-3">各病区平均队长对比</h2>
      <div className="space-y-2">
        {sortedMetrics.map((dept) => {
          const deptId = dept.deptId || dept.dept_id || '';
          const deptName = dept.deptName || dept.dept_name || deptId;
          const Lq = dept.avgQueueLength ?? dept.avg_queue_length ?? dept.Lq ?? 0;
          const width = maxLq > 0 ? (Lq / maxLq) * 100 : 0;

          return (
            <div key={deptId} className="flex items-center gap-2">
              <span className="w-20 text-sm truncate" title={deptName}>
                {deptName}
              </span>
              <div className="flex-1 bg-gray-100 rounded-full h-4 relative">
                <div
                  className={`h-4 rounded-full ${
                    Lq > 5 ? 'bg-red-500' : Lq > 2 ? 'bg-yellow-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${width}%` }}
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium">
                  {Lq.toFixed(2)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default QueueChart;