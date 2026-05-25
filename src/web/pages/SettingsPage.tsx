import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import WebhookForm from '../components/WebhookForm';
import { getPushConfig, savePushConfig, testWebhook, getAlertHistory, AlertRecord } from '../api/push';

export default function SettingsPage() {
  const navigate = useNavigate();
  const [config, setConfig] = useState({ webhookUrl: '', thresholdRho: 0.85 });
  const [alertHistory, setAlertHistory] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load saved config from localStorage
    const savedConfig = getPushConfig();
    if (savedConfig) {
      setConfig(savedConfig);
    }
    // Load alert history
    loadAlertHistory();
  }, []);

  const loadAlertHistory = async () => {
    try {
      const history = await getAlertHistory(50);
      setAlertHistory(history);
    } catch (err) {
      console.error('Failed to load alert history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (webhookUrl: string, thresholdRho: number) => {
    // Save to localStorage
    savePushConfig({ webhookUrl, thresholdRho });
    setConfig({ webhookUrl, thresholdRho });

    // Also save to server for persistence
    try {
      await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:3000'}/api/push/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl, thresholdRho }),
      });
    } catch (err) {
      console.error('Failed to sync config to server:', err);
    }
  };

  const handleTest = async (webhookUrl: string): Promise<boolean> => {
    return testWebhook(webhookUrl);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusIcon = (sent: boolean) => {
    return sent ? '✅' : '❌';
  };

  const getUtilizationClass = (utilization: number) => {
    if (utilization >= 0.85) return 'text-red-600';
    if (utilization >= 0.6) return 'text-yellow-600';
    return 'text-green-600';
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">系统设置</h1>
            <p className="text-gray-600">配置企业微信推送和查看告警历史</p>
          </div>
          <Link
            to="/"
            className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            返回主页
          </Link>
        </header>

        <div className="space-y-6">
          {/* Webhook Configuration */}
          <WebhookForm
            webhookUrl={config.webhookUrl}
            thresholdRho={config.thresholdRho}
            onSave={handleSave}
            onTest={handleTest}
          />

          {/* Alert History */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">告警历史</h3>

            {loading ? (
              <div className="text-center py-4 text-gray-500">加载中...</div>
            ) : alertHistory.length === 0 ? (
              <div className="text-center py-4 text-gray-500">暂无告警记录</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">病区</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">利用率</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">队长</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">等待时长</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {alertHistory.map((record, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-2">{getStatusIcon(record.sent)}</td>
                        <td className="px-4 py-2">
                          <span className="font-medium">{record.deptName}</span>
                          <span className="text-gray-500 text-sm ml-1">({record.deptId})</span>
                        </td>
                        <td className={`px-4 py-2 font-medium ${getUtilizationClass(record.utilization)}`}>
                          {(record.utilization * 100).toFixed(1)}%
                        </td>
                        <td className="px-4 py-2">{record.avgQueueLength.toFixed(2)}</td>
                        <td className="px-4 py-2">{record.avgWaitTime.toFixed(1)}s</td>
                        <td className="px-4 py-2 text-gray-500 text-sm">{formatTime(record.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Configuration Guide */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">配置说明</h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div>
                <h4 className="font-medium text-gray-800">1. 获取企业微信群机器人 Webhook</h4>
                <ol className="list-decimal list-inside ml-4 space-y-1">
                  <li>在企业微信群中添加"自定义机器人"</li>
                  <li>复制机器人 Webhook URL</li>
                  <li>将 URL 填入上方配置表单</li>
                </ol>
              </div>
              <div>
                <h4 className="font-medium text-gray-800">2. 设置告警阈值</h4>
                <p className="ml-4">建议设置为 0.75-0.90，当护士利用率超过此值时会收到告警通知</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800">3. 测试推送</h4>
                <p className="ml-4">配置完成后点击"发送测试消息"验证连接是否正常</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}