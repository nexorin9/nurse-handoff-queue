import axios from "axios";
import { DeptMetrics, WeComMessage } from "../types";
import { logger } from "../utils/logger";

// Threshold for alert (utilization > this triggers alert)
const DEFAULT_THRESHOLD_RHO = 0.85;

function getConfig(): { wecomWebhookUrl: string; wecomThresholdRho: number } {
  return {
    wecomWebhookUrl: process.env.WECOM_WEBHOOK_URL || "",
    wecomThresholdRho: parseFloat(process.env.WECOM_THRESHOLD_RHO || String(DEFAULT_THRESHOLD_RHO)),
  };
}

export class WeComWebhook {
  private webhookUrl: string;
  private thresholdRho: number;
  private dryRun: boolean;

  constructor(webhookUrl?: string, thresholdRho: number = DEFAULT_THRESHOLD_RHO, dryRun: boolean = false) {
    const config = getConfig();
    this.webhookUrl = webhookUrl || config.wecomWebhookUrl;
    this.thresholdRho = thresholdRho || config.wecomThresholdRho;
    this.dryRun = dryRun;
  }

  /**
   * Check if a department's utilization exceeds the threshold
   */
  shouldAlert(metrics: DeptMetrics): boolean {
    return metrics.utilization > this.thresholdRho;
  }

  /**
   * Build WeCom markdown message for alert
   */
  buildAlertMessage(metrics: DeptMetrics): WeComMessage {
    const utilizationPercent = (metrics.utilization * 100).toFixed(1);
    const waitTimeSeconds = metrics.avgWaitTime.toFixed(1);
    const queueLength = metrics.avgQueueLength.toFixed(2);

    let suggestion = "";
    if (metrics.utilization >= 0.95) {
      suggestion = "🔴 紧急建议：立即调配人员支援，减少交班等待时间";
    } else if (metrics.utilization >= 0.90) {
      suggestion = "🟠 建议：加快交班节奏，或临时补充人力";
    } else if (metrics.utilization >= this.thresholdRho) {
      suggestion = "🟡 注意：关注排队情况，必要时启动预备队";
    }

    const markdown: WeComMessage = {
      msgtype: "markdown",
      markdown: {
        content: `## 护理交班告警 🚨

**病区**: ${metrics.deptName} (${metrics.deptId})

**当前态势**:
- 护士利用率: ${utilizationPercent}%
- 平均队长: ${queueLength} 人
- 平均等待时长: ${waitTimeSeconds} 秒

${suggestion}

---
*系统自动生成 • ${new Date().toLocaleString("zh-CN")}*`,
      },
    };

    return markdown;
  }

  /**
   * Send alert card to WeCom webhook
   */
  async sendAlertCard(metrics: DeptMetrics): Promise<void> {
    if (this.dryRun) {
      logger.info("[DRY-RUN] Would send WeCom alert", {
        deptId: metrics.deptId,
        deptName: metrics.deptName,
        utilization: metrics.utilization,
      });
      console.log("\n[DRY-RUN] WeCom Alert:");
      console.log(JSON.stringify(this.buildAlertMessage(metrics), null, 2));
      return;
    }

    if (!this.webhookUrl) {
      logger.warn("WeCom webhook URL not configured, skipping alert");
      return;
    }

    const message = this.buildAlertMessage(metrics);

    try {
      const response = await axios.post(this.webhookUrl, message, {
        headers: { "Content-Type": "application/json" },
        timeout: 10000,
      });

      if (response.data?.errcode === 0) {
        logger.info("WeCom alert sent successfully", { deptId: metrics.deptId });
      } else {
        const err = new Error(`WeCom API error: ${response.data?.errmsg || "unknown"}`) as Error & { code?: number };
        err.code = response.data?.errcode;
        logger.error("WeCom API returned error", { errcode: response.data?.errcode, errmsg: response.data?.errmsg });
        throw err;
      }
    } catch (err) {
      logger.error("Failed to send WeCom alert", { error: String(err) });
      throw err;
    }
  }

  /**
   * Send a test message to verify webhook configuration
   */
  async sendTestMessage(): Promise<boolean> {
    if (this.dryRun) {
      logger.info("[DRY-RUN] Would send WeCom test message");
      return true;
    }

    if (!this.webhookUrl) {
      logger.warn("WeCom webhook URL not configured");
      return false;
    }

    const testMessage: WeComMessage = {
      msgtype: "markdown",
      markdown: {
        content: `## ✅ 护理交班排队系统 连接测试

企业微信推送通道配置正常！

发送时间: ${new Date().toLocaleString("zh-CN")}`,
      },
    };

    try {
      const response = await axios.post(this.webhookUrl, testMessage, {
        headers: { "Content-Type": "application/json" },
        timeout: 10000,
      });

      return response.data?.errcode === 0;
    } catch (err) {
      logger.error("WeCom test message failed", { error: String(err) });
      return false;
    }
  }
}

// Singleton instance for reuse
let instance: WeComWebhook | null = null;

export function initWeComWebhook(webhookUrl?: string, thresholdRho?: number, dryRun?: boolean): WeComWebhook {
  instance = new WeComWebhook(webhookUrl, thresholdRho, dryRun);
  return instance;
}

export function getWeComWebhook(): WeComWebhook {
  if (!instance) {
    instance = new WeComWebhook();
  }
  return instance;
}