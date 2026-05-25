import React, { useState, useCallback } from 'react';
import FileDropZone from '../components/FileDropZone';
import { uploadAndCalculate, BatchResult } from '../api/upload';
import { DeptMetrics } from '../../types';
import QueueChart from '../components/QueueChart';
import DeptCard from '../components/DeptCard';

interface ImportPageProps {
  onDataImported?: (data: DeptMetrics[]) => void;
  onNavigateHome?: () => void;
}

type UploadState = 'idle' | 'uploading' | 'success' | 'error';

export default function ImportPage({ onDataImported, onNavigateHome }: ImportPageProps) {
  const [state, setState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchResult | null>(null);

  const handleFileAccepted = useCallback(async (file: File) => {
    setState('uploading');
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      const batchResult = await uploadAndCalculate(file, setProgress);
      setResult(batchResult);
      setState('success');

      if (batchResult.results.length > 0 && onDataImported) {
        onDataImported(batchResult.results);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setState('error');
    }
  }, [onDataImported]);

  const handleReset = useCallback(() => {
    setState('idle');
    setProgress(0);
    setError(null);
    setResult(null);
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">批量导入数据</h1>
            <p className="text-gray-600">上传 JSON 或 CSV 文件，批量计算各病区排队指标</p>
          </div>
          {onNavigateHome && (
            <button
              onClick={onNavigateHome}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-gray-700 transition-colors"
            >
              返回主页
            </button>
          )}
        </header>

        {state === 'idle' && (
          <FileDropZone
            onFileAccepted={handleFileAccepted}
            accept=".json,.csv"
            maxSizeMB={10}
            disabled={state === 'uploading'}
          />
        )}

        {state === 'uploading' && (
          <div className="bg-white rounded-lg p-8 shadow">
            <div className="flex flex-col items-center gap-4">
              <div className="w-full max-w-md">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <p className="text-gray-600">正在上传和处理文件... {progress}%</p>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="bg-white rounded-lg p-8 shadow">
            <div className="text-center">
              <div className="text-red-500 text-5xl mb-4">✕</div>
              <h2 className="text-xl font-bold text-red-600 mb-2">上传失败</h2>
              <p className="text-gray-600 mb-4">{error}</p>
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                重新上传
              </button>
            </div>
          </div>
        )}

        {state === 'success' && result && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg p-6 shadow">
              <h2 className="text-xl font-bold text-green-600 mb-4">导入完成</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600">{result.total}</div>
                  <div className="text-gray-600 text-sm">总病区数</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600">{result.successful}</div>
                  <div className="text-gray-600 text-sm">成功</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-red-600">{result.failed}</div>
                  <div className="text-gray-600 text-sm">失败</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-purple-600">{result.results.length}</div>
                  <div className="text-gray-600 text-sm">有效结果</div>
                </div>
              </div>
            </div>

            {result.errors && result.errors.length > 0 && (
              <div className="bg-white rounded-lg p-6 shadow">
                <h3 className="text-lg font-bold text-red-600 mb-3">失败详情</h3>
                <div className="space-y-2">
                  {result.errors.map((err, idx) => (
                    <div key={idx} className="p-3 bg-red-50 rounded-lg text-red-700 text-sm">
                      <span className="font-medium">{err.deptId}:</span> {err.error}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.results.length > 0 && (
              <div className="bg-white rounded-lg p-6 shadow">
                <h3 className="text-lg font-bold text-gray-800 mb-4">排队态势预览</h3>
                <div className="mb-4">
                  <QueueChart metrics={result.results} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {result.results.map((dept) => (
                    <DeptCard key={dept.deptId || dept.dept_id} metrics={dept} />
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-4 justify-center">
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                继续导入
              </button>
              {onNavigateHome && (
                <button
                  onClick={onNavigateHome}
                  className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
                >
                  返回主页
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}