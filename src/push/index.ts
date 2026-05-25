import { WeComWebhook, getWeComWebhook, initWeComWebhook } from "./wecom";
import { DeptMetrics } from "../types";
import { logger } from "../utils/logger";

// Alert history record
interface AlertHistoryEntry {
  deptId: string;
  deptName: string;
  utilization: number;
  avgQueueLength: number;
  avgWaitTime: number;
  timestamp: number;
  sent: boolean;
}

// In-memory alert history (in production would use a database)
const alertHistory: AlertHistoryEntry[] = [];

// Track which departments have been alerted recently (to avoid duplicate alerts)
const recentAlerts: Map<string, number> = new Map();
const ALERT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes cooldown

export { WeComWebhook };

/**
 * Check departments and send alerts for any that exceed threshold
 */
export async function checkAndPushAlerts(
  deptMetricsList: DeptMetrics[],
  options: { dryRun?: boolean; forceAlert?: boolean } = {}
): Promise<{ alerted: number; skipped: number }> {
  const webhook = getWeComWebhook();
  let alerted = 0;
  let skipped = 0;

  for (const metrics of deptMetricsList) {
    // Check if this department was alerted recently
    const lastAlert = recentAlerts.get(metrics.deptId);
    const now = Date.now();

    if (!options.forceAlert && lastAlert && (now - lastAlert) < ALERT_COOLDOWN_MS) {
      logger.debug("Skipping alert for dept (cooldown)", {
        deptId: metrics.deptId,
        lastAlert: new Date(lastAlert).toISOString(),
        cooldownRemaining: `${((ALERT_COOLDOWN_MS - (now - lastAlert)) / 1000).toFixed(0)}s`,
      });
      skipped++;
      continue;
    }

    // Check if utilization exceeds threshold
    if (!webhook.shouldAlert(metrics)) {
      skipped++;
      continue;
    }

    try {
      await webhook.sendAlertCard(metrics);

      // Record successful alert
      recentAlerts.set(metrics.deptId, now);
      alertHistory.unshift({
        deptId: metrics.deptId,
        deptName: metrics.deptName,
        utilization: metrics.utilization,
        avgQueueLength: metrics.avgQueueLength,
        avgWaitTime: metrics.avgWaitTime,
        timestamp: now,
        sent: true,
      });

      // Keep only last 1000 alerts in memory
      if (alertHistory.length > 1000) {
        alertHistory.pop();
      }

      alerted++;
    } catch (err) {
      // Record failed alert attempt
      alertHistory.unshift({
        deptId: metrics.deptId,
        deptName: metrics.deptName,
        utilization: metrics.utilization,
        avgQueueLength: metrics.avgQueueLength,
        avgWaitTime: metrics.avgWaitTime,
        timestamp: now,
        sent: false,
      });

      logger.error("Failed to send alert for dept", { deptId: metrics.deptId, error: String(err) });
    }
  }

  return { alerted, skipped };
}

/**
 * Get alert history with optional filtering
 */
export function getAlertHistory(options: { limit?: number; deptId?: string } = {}): AlertHistoryEntry[] {
  const limit = options.limit || 100;
  let history = alertHistory;

  if (options.deptId) {
    history = history.filter((h) => h.deptId === options.deptId);
  }

  return history.slice(0, limit);
}

/**
 * Clear alert history
 */
export function clearAlertHistory(): void {
  alertHistory.length = 0;
  recentAlerts.clear();
}

/**
 * Initialize the push scheduler
 * This sets up periodic checking if needed
 */
export function initPushScheduler(options: {
  webhookUrl?: string;
  thresholdRho?: number;
  dryRun?: boolean;
  pushIntervalSeconds?: number;
}): { stop: () => void } {
  const { dryRun = false, pushIntervalSeconds = 60 } = options;

  // Initialize the webhook with configuration
  initWeComWebhook(options.webhookUrl, options.thresholdRho, dryRun);

  logger.info("Push scheduler initialized", {
    dryRun,
    pushIntervalSeconds,
  });

  // Return a stop function (no actual interval running unless explicitly started)
  return {
    stop: () => {
      logger.info("Push scheduler stopped");
    },
  };
}