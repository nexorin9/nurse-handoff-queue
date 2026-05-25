import { DeptInput, DeptMetrics } from "../types";
import { logger } from "../utils/logger";

const DEFAULT_TIMEOUT = 10000;

export interface QueueEngineConfig {
  baseUrl: string;
  timeout?: number;
}

export class QueueEngineClient {
  private baseUrl: string;
  private timeout: number;

  constructor(config: QueueEngineConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      return data as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async callHealth(): Promise<boolean> {
    try {
      await this.request<{ status: string }>("/api/v1/health", {
        method: "GET",
      });
      return true;
    } catch (err) {
      logger.error("Health check failed", { error: String(err) });
      return false;
    }
  }

  async callQueueEngine(input: DeptInput): Promise<DeptMetrics> {
    logger.info("Calling queue engine", { deptId: input.deptId });
    return this.request<DeptMetrics>("/api/v1/calculate", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }
}

let defaultClient: QueueEngineClient | null = null;

export function initQueueEngineClient(baseUrl: string): QueueEngineClient {
  defaultClient = new QueueEngineClient({ baseUrl });
  return defaultClient;
}

export function getQueueEngineClient(): QueueEngineClient {
  if (!defaultClient) {
    defaultClient = new QueueEngineClient({ baseUrl: "http://127.0.0.1:8080" });
  }
  return defaultClient;
}