const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

export interface AlertRecord {
  deptId: string;
  deptName: string;
  utilization: number;
  avgQueueLength: number;
  avgWaitTime: number;
  timestamp: number;
  sent: boolean;
}

export interface PushConfig {
  webhookUrl: string;
  thresholdRho: number;
}

/**
 * Test WeChat webhook by sending a test message
 */
export async function testWebhook(webhookUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/api/push/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ webhookUrl }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Save push configuration (stored in localStorage on client side)
 */
export function savePushConfig(config: PushConfig): void {
  localStorage.setItem('wecom_config', JSON.stringify(config));
}

/**
 * Get push configuration from localStorage
 */
export function getPushConfig(): PushConfig | null {
  const stored = localStorage.getItem('wecom_config');
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

/**
 * Get alert history
 */
export async function getAlertHistory(limit: number = 100): Promise<AlertRecord[]> {
  const response = await fetch(`${API_BASE}/api/alerts/history?limit=${limit}`);
  if (!response.ok) {
    throw new Error('Failed to fetch alert history');
  }
  return response.json();
}

/**
 * Clear alert history
 */
export async function clearAlertHistory(): Promise<void> {
  const response = await fetch(`${API_BASE}/api/alerts/history`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to clear alert history');
  }
}

/**
 * Trigger push for specific metrics (for testing)
 */
export async function triggerPush(metrics: unknown[]): Promise<{ alerted: number; skipped: number }> {
  const response = await fetch(`${API_BASE}/api/push/trigger`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ metrics }),
  });
  if (!response.ok) {
    throw new Error('Failed to trigger push');
  }
  return response.json();
}