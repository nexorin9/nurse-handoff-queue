import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { QueueEngineClient, initQueueEngineClient } from "./client";
import { DeptInput, DeptMetrics } from "../types";
import { logger } from "../utils/logger";
import { deptMetricsToCsv } from "../utils/csv";
import { generateReport } from "../utils/report";
import { checkAndPushAlerts, getAlertHistory, clearAlertHistory, initPushScheduler } from "../push";
import { initWeComWebhook } from "../push/wecom";
import { rateLimiter, apiKeyAuth } from "./auth";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);
const GOLANG_ENGINE_URL = process.env.GOLANG_ENGINE_URL || "http://127.0.0.1:8080";

// Initialize queue engine client
initQueueEngineClient(GOLANG_ENGINE_URL);

function getQueueEngineClient(): QueueEngineClient {
  return new QueueEngineClient({ baseUrl: GOLANG_ENGINE_URL });
}

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error("Unhandled error", { error: err.message, stack: err.stack });
  res.status(500).json({
    error: "Internal server error",
    message: err.message,
  });
});

// Rate limiting for all API routes (applied before auth)
app.use("/api/", rateLimiter);

// Health check endpoint (no auth required)
app.get("/api/health", async (_req: Request, res: Response) => {
  try {
    const client = getQueueEngineClient();
    const golangHealth = await client.callHealth();
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      golangEngine: golangHealth ? "healthy" : "unreachable",
    });
  } catch (err) {
    res.status(503).json({
      status: "degraded",
      timestamp: new Date().toISOString(),
      golangEngine: "unreachable",
      error: String(err),
    });
  }
});

// Calculate department metrics - POST /api/dept-metrics (protected)
app.post("/api/dept-metrics", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const input: DeptInput = req.body;

    if (!input.deptId || !input.events || !Array.isArray(input.events)) {
      res.status(400).json({
        error: "Invalid input",
        message: "deptId and events array are required",
      });
      return;
    }

    // Validate events
    for (const event of input.events) {
      if (!event.arrivalTime || !event.startTime || !event.endTime) {
        res.status(400).json({
          error: "Invalid input",
          message: "Each event must have arrivalTime, startTime, and endTime",
        });
        return;
      }
    }

    const client = getQueueEngineClient();
    const metrics = await client.callQueueEngine(input);

    logger.info("Calculated metrics for department", { deptId: input.deptId });
    res.json(metrics);
  } catch (err) {
    logger.error("Failed to calculate dept metrics", { error: String(err) });
    res.status(500).json({
      error: "Calculation failed",
      message: String(err),
    });
  }
});

// Batch calculate multiple departments - POST /api/calculate-batch (protected)
app.post("/api/calculate-batch", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const inputs: DeptInput[] = req.body;

    if (!Array.isArray(inputs) || inputs.length === 0) {
      res.status(400).json({
        error: "Invalid input",
        message: "Expected array of DeptInput",
      });
      return;
    }

    // Validate all inputs
    for (const input of inputs) {
      if (!input.deptId || !input.events || !Array.isArray(input.events)) {
        res.status(400).json({
          error: "Invalid input",
          message: `Invalid DeptInput for deptId: ${input.deptId || "unknown"}`,
        });
        return;
      }
    }

    const client = getQueueEngineClient();
    const results: DeptMetrics[] = [];
    const errors: { deptId: string; error: string }[] = [];

    for (const input of inputs) {
      try {
        const metrics = await client.callQueueEngine(input);
        results.push(metrics);
      } catch (err) {
        logger.error("Batch calculation failed for dept", { deptId: input.deptId, error: String(err) });
        errors.push({ deptId: input.deptId, error: String(err) });
      }
    }

    res.json({
      results,
      total: inputs.length,
      successful: results.length,
      failed: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    logger.error("Batch calculation failed", { error: String(err) });
    res.status(500).json({
      error: "Batch calculation failed",
      message: String(err),
    });
  }
});

// CSV export endpoint - GET /api/dept-metrics/csv (protected)
app.get("/api/dept-metrics/csv", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const { data } = req.query;
    if (!data) {
      res.status(400).json({
        error: "Invalid input",
        message: "Missing 'data' query parameter with DeptMetrics JSON array",
      });
      return;
    }

    let metrics: DeptMetrics[];
    try {
      metrics = JSON.parse(data as string);
    } catch {
      res.status(400).json({
        error: "Invalid input",
        message: "Failed to parse 'data' as JSON",
      });
      return;
    }

    if (!Array.isArray(metrics)) {
      res.status(400).json({
        error: "Invalid input",
        message: "'data' must be an array of DeptMetrics",
      });
      return;
    }

    const csv = deptMetricsToCsv(metrics);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=dept-metrics.csv");
    res.send(csv);
  } catch (err) {
    logger.error("CSV export failed", { error: String(err) });
    res.status(500).json({
      error: "CSV export failed",
      message: String(err),
    });
  }
});

// Formatted text report - GET /api/dept-metrics/report (protected)
app.get("/api/dept-metrics/report", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const { data } = req.query;
    if (!data) {
      res.status(400).json({
        error: "Invalid input",
        message: "Missing 'data' query parameter with DeptMetrics JSON array",
      });
      return;
    }

    let metrics: DeptMetrics[];
    try {
      metrics = JSON.parse(data as string);
    } catch {
      res.status(400).json({
        error: "Invalid input",
        message: "Failed to parse 'data' as JSON",
      });
      return;
    }

    if (!Array.isArray(metrics)) {
      res.status(400).json({
        error: "Invalid input",
        message: "'data' must be an array of DeptMetrics",
      });
      return;
    }

    const lines: string[] = [
      "=".repeat(60),
      "            护理交班排队态势报告",
      "=".repeat(60),
      "",
      `生成时间: ${new Date().toLocaleString("zh-CN")}`,
      "",
    ];

    for (const m of metrics) {
      const status =
        m.utilization >= 0.85 ? "🔴 拥挤" : m.utilization >= 0.6 ? "🟡 较忙" : "🟢 正常";
      lines.push(`【${m.deptName}】(${m.deptId}) ${status}`);
      lines.push(`  平均队长: ${m.avgQueueLength.toFixed(2)} 人`);
      lines.push(`  平均等待: ${m.avgWaitTime.toFixed(1)} 秒`);
      lines.push(`  护士利用率: ${(m.utilization * 100).toFixed(1)}%`);
      lines.push(`  系统繁忙概率: ${(m.busyProbability * 100).toFixed(1)}%`);
      lines.push("");
    }

    lines.push("=".repeat(60));
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(lines.join("\n"));
  } catch (err) {
    logger.error("Report generation failed", { error: String(err) });
    res.status(500).json({
      error: "Report generation failed",
      message: String(err),
    });
  }
});

// Printable HTML report - GET /api/dept-metrics/printable (protected)
app.get("/api/dept-metrics/printable", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const { data } = req.query;
    if (!data) {
      res.status(400).json({
        error: "Invalid input",
        message: "Missing 'data' query parameter with DeptMetrics JSON array",
      });
      return;
    }

    let metrics: DeptMetrics[];
    try {
      metrics = JSON.parse(data as string);
    } catch {
      res.status(400).json({
        error: "Invalid input",
        message: "Failed to parse 'data' as JSON",
      });
      return;
    }

    if (!Array.isArray(metrics)) {
      res.status(400).json({
        error: "Invalid input",
        message: "'data' must be an array of DeptMetrics",
      });
      return;
    }

    const html = generateReport(metrics);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=dept-metrics-report.html");
    res.send(html);
  } catch (err) {
    logger.error("Printable report generation failed", { error: String(err) });
    res.status(500).json({
      error: "Report generation failed",
      message: String(err),
    });
  }
});

// Alert history - GET /api/alerts/history (protected)
app.get("/api/alerts/history", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 100;
    const deptId = req.query.deptId as string | undefined;
    const history = getAlertHistory({ limit, deptId });
    res.json(history);
  } catch (err) {
    logger.error("Failed to get alert history", { error: String(err) });
    res.status(500).json({
      error: "Failed to get alert history",
      message: String(err),
    });
  }
});

// Alert history - DELETE /api/alerts/history (protected)
app.delete("/api/alerts/history", apiKeyAuth, async (_req: Request, res: Response) => {
  try {
    clearAlertHistory();
    res.json({ success: true });
  } catch (err) {
    logger.error("Failed to clear alert history", { error: String(err) });
    res.status(500).json({
      error: "Failed to clear alert history",
      message: String(err),
    });
  }
});

// WeChat push configuration - POST /api/push/config (protected)
app.post("/api/push/config", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const { webhookUrl, thresholdRho, dryRun } = req.body;

    // Initialize webhook with provided config
    initWeComWebhook(webhookUrl, thresholdRho || 0.85, dryRun || false);

    // Also initialize push scheduler
    initPushScheduler({
      webhookUrl,
      thresholdRho: thresholdRho || 0.85,
      dryRun: dryRun || false,
    });

    logger.info("Push config updated", { webhookUrl, thresholdRho, dryRun });
    res.json({ success: true });
  } catch (err) {
    logger.error("Failed to update push config", { error: String(err) });
    res.status(500).json({
      error: "Failed to update push config",
      message: String(err),
    });
  }
});

// Test WeChat webhook - POST /api/push/test (protected)
app.post("/api/push/test", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const { webhookUrl } = req.body;

    if (!webhookUrl) {
      res.status(400).json({
        error: "Invalid input",
        message: "webhookUrl is required",
      });
      return;
    }

    // Create temporary webhook instance for testing
    const tempWebhook = new (await import("../push/wecom")).WeComWebhook(webhookUrl, 0.85);
    const success = await tempWebhook.sendTestMessage();

    if (success) {
      res.json({ success: true, message: "Test message sent successfully" });
    } else {
      res.status(400).json({
        success: false,
        message: "Failed to send test message",
      });
    }
  } catch (err) {
    logger.error("Push test failed", { error: String(err) });
    res.status(500).json({
      error: "Push test failed",
      message: String(err),
    });
  }
});

// Trigger push manually - POST /api/push/trigger (protected)
app.post("/api/push/trigger", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const metrics: DeptMetrics[] = req.body.metrics;

    if (!Array.isArray(metrics) || metrics.length === 0) {
      res.status(400).json({
        error: "Invalid input",
        message: "metrics array is required",
      });
      return;
    }

    const result = await checkAndPushAlerts(metrics, { forceAlert: true });
    res.json(result);
  } catch (err) {
    logger.error("Push trigger failed", { error: String(err) });
    res.status(500).json({
      error: "Push trigger failed",
      message: String(err),
    });
  }
});

// Start server
export function startServer(port: number = PORT): Promise<void> {
  return new Promise((resolve) => {
    app.listen(port, () => {
      logger.info(`Express server listening on port ${port}`);
      resolve();
    });
  });
}

// Export for testing
export { app };

// Start if running directly
if (require.main === module) {
  startServer(PORT).catch((err) => {
    logger.error("Failed to start server", { error: String(err) });
    process.exit(1);
  });
}