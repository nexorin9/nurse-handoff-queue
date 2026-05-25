import React from 'react';

interface LastUpdateProps {
  date: Date | null;
  onRefresh: () => void;
}

function LastUpdate({ date, onRefresh }: LastUpdateProps) {
  const formatTime = (d: Date) => {
    return d.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="flex items-center gap-3 text-sm text-gray-600">
      {date && (
        <span>最后更新: {formatTime(date)}</span>
      )}
      <button
        onClick={onRefresh}
        className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
      >
        刷新
      </button>
    </div>
  );
}

export default LastUpdate;