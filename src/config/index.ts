import fs from "fs";
import { AppConfig } from "../types";

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: AppConfig = {
  golangEngineUrl: process.env.GOLANG_ENGINE_URL || "http://127.0.0.1:8080",
  port: parseInt(process.env.PORT || "3000", 10),
  wecomWebhookUrl: process.env.WECOM_WEBHOOK_URL || "",
  wecomThresholdRho: parseFloat(process.env.WECOM_THRESHOLD_RHO || "0.85"),
  pushIntervalSeconds: parseInt(process.env.PUSH_INTERVAL_SECONDS || "60", 10),
};

/**
 * Load configuration from environment variables and optional config file
 */
export function loadConfig(configPath?: string): AppConfig {
  const config = { ...DEFAULT_CONFIG };

  // Load from config file if provided
  if (configPath && fs.existsSync(configPath)) {
    try {
      const fileContent = fs.readFileSync(configPath, "utf-8");
      const fileConfig = JSON.parse(fileContent);

      // Merge file config with environment config (env takes precedence)
      if (fileConfig.golangEngineUrl) {
        config.golangEngineUrl = fileConfig.golangEngineUrl;
      }
      if (fileConfig.port) {
        config.port = fileConfig.port;
      }
      if (fileConfig.wecomWebhookUrl) {
        config.wecomWebhookUrl = fileConfig.wecomWebhookUrl;
      }
      if (fileConfig.wecomThresholdRho !== undefined) {
        config.wecomThresholdRho = fileConfig.wecomThresholdRho;
      }
      if (fileConfig.pushIntervalSeconds) {
        config.pushIntervalSeconds = fileConfig.pushIntervalSeconds;
      }
    } catch (error) {
      console.error(`Failed to parse config file: ${configPath}`, error);
    }
  }

  // Environment variables override file config
  if (process.env.GOLANG_ENGINE_URL) {
    config.golangEngineUrl = process.env.GOLANG_ENGINE_URL;
  }
  if (process.env.PORT) {
    config.port = parseInt(process.env.PORT, 10);
  }
  if (process.env.WECOM_WEBHOOK_URL) {
    config.wecomWebhookUrl = process.env.WECOM_WEBHOOK_URL;
  }
  if (process.env.WECOM_THRESHOLD_RHO) {
    config.wecomThresholdRho = parseFloat(process.env.WECOM_THRESHOLD_RHO);
  }
  if (process.env.PUSH_INTERVAL_SECONDS) {
    config.pushIntervalSeconds = parseInt(process.env.PUSH_INTERVAL_SECONDS, 10);
  }

  return config;
}

/**
 * Validate configuration
 */
export function validateConfig(config: AppConfig): boolean {
  if (config.port <= 0 || config.port > 65535) {
    console.error("Invalid port number");
    return false;
  }

  if (config.wecomThresholdRho < 0 || config.wecomThresholdRho > 1) {
    console.error("WECOM threshold must be between 0 and 1");
    return false;
  }

  if (config.pushIntervalSeconds <= 0) {
    console.error("Push interval must be positive");
    return false;
  }

  // Validate URL format
  try {
    new URL(config.golangEngineUrl);
  } catch {
    console.error("Invalid Golang engine URL");
    return false;
  }

  return true;
}

/**
 * Get configuration (singleton pattern for app-wide config)
 */
let appConfig: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!appConfig) {
    appConfig = loadConfig();
  }
  return appConfig;
}

/**
 * Reset config (useful for testing)
 */
export function resetConfig(): void {
  appConfig = null;
}

export default { loadConfig, getConfig, validateConfig, resetConfig };