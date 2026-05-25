import React, { useState } from 'react';

interface WebhookFormProps {
  webhookUrl: string;
  thresholdRho: number;
  onSave: (webhookUrl: string, thresholdRho: number) => void;
  onTest: (webhookUrl: string) => Promise<boolean>;
}

export default function WebhookForm({ webhookUrl, thresholdRho, onSave, onTest }: WebhookFormProps) {
  const [url, setUrl] = useState(webhookUrl);
  const [threshold, setThreshold] = useState(thresholdRho);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const success = await onTest(url);
      setTestResult({
        success,
        message: success ? '测试消息发送成功！' : '测试消息发送失败，请检查 URL 和群配置',
      });
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof Error ? err.message : '测试失败',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSave(url, threshold);
    setTestResult(null);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">企业微信配置</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Webhook URL
          </label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-500 mt-1">
            在企业微信群中添加"自定义机器人"，复制 Webhook URL 填入上方
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            利用率告警阈值 (ρ)
          </label>
          <input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value) || 0.85)}
            min="0"
            max="1"
            step="0.05"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-500 mt-1">
            当护士利用率超过此值时发送告警（建议 0.75-0.90）
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md transition-colors"
          >
            保存配置
          </button>
          <button
            onClick={handleTest}
            disabled={testing || !url}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md transition-colors disabled:opacity-50"
          >
            {testing ? '发送中...' : '发送测试消息'}
          </button>
        </div>

        {testResult && (
          <div
            className={`p-3 rounded-md ${
              testResult.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            {testResult.message}
          </div>
        )}
      </div>
    </div>
  );
}