import { loadConfig, validateConfig, resetConfig } from "./index";
import { AppConfig } from "../types";

describe("Config Module", () => {
  beforeEach(() => {
    resetConfig();
    // Clear environment variables
    delete process.env.GOLANG_ENGINE_URL;
    delete process.env.PORT;
    delete process.env.WECOM_WEBHOOK_URL;
    delete process.env.WECOM_THRESHOLD_RHO;
    delete process.env.PUSH_INTERVAL_SECONDS;
  });

  describe("loadConfig", () => {
    it("should return default config when no env vars or config file", () => {
      const config = loadConfig();
      expect(config.golangEngineUrl).toBe("http://127.0.0.1:8080");
      expect(config.port).toBe(3000);
      expect(config.wecomThresholdRho).toBe(0.85);
      expect(config.pushIntervalSeconds).toBe(60);
    });

    it("should load config from environment variables", () => {
      process.env.GOLANG_ENGINE_URL = "http://localhost:9090";
      process.env.PORT = "4000";
      process.env.WECOM_THRESHOLD_RHO = "0.9";

      const config = loadConfig();
      expect(config.golangEngineUrl).toBe("http://localhost:9090");
      expect(config.port).toBe(4000);
      expect(config.wecomThresholdRho).toBe(0.9);
    });

    it("should load config from config file", () => {
      const config = loadConfig("./data/config.example.json");
      expect(config.golangEngineUrl).toBe("http://127.0.0.1:8080");
      expect(config.port).toBe(3000);
      expect(config.wecomThresholdRho).toBe(0.85);
    });

    it("should prefer environment variables over config file", () => {
      process.env.PORT = "5000";
      const config = loadConfig("./data/config.example.json");
      expect(config.port).toBe(5000);
    });

    it("should return default when config file does not exist", () => {
      const config = loadConfig("./non_existent_config.json");
      expect(config.port).toBe(3000);
    });
  });

  describe("validateConfig", () => {
    it("should return true for valid config", () => {
      const config: AppConfig = {
        golangEngineUrl: "http://127.0.0.1:8080",
        port: 3000,
        wecomWebhookUrl: "",
        wecomThresholdRho: 0.85,
        pushIntervalSeconds: 60,
      };
      expect(validateConfig(config)).toBe(true);
    });

    it("should return false for invalid port", () => {
      const config: AppConfig = {
        golangEngineUrl: "http://127.0.0.1:8080",
        port: -1,
        wecomWebhookUrl: "",
        wecomThresholdRho: 0.85,
        pushIntervalSeconds: 60,
      };
      expect(validateConfig(config)).toBe(false);
    });

    it("should return false for port > 65535", () => {
      const config: AppConfig = {
        golangEngineUrl: "http://127.0.0.1:8080",
        port: 70000,
        wecomWebhookUrl: "",
        wecomThresholdRho: 0.85,
        pushIntervalSeconds: 60,
      };
      expect(validateConfig(config)).toBe(false);
    });

    it("should return false for invalid threshold", () => {
      const config: AppConfig = {
        golangEngineUrl: "http://127.0.0.1:8080",
        port: 3000,
        wecomWebhookUrl: "",
        wecomThresholdRho: 1.5,
        pushIntervalSeconds: 60,
      };
      expect(validateConfig(config)).toBe(false);
    });

    it("should return false for invalid push interval", () => {
      const config: AppConfig = {
        golangEngineUrl: "http://127.0.0.1:8080",
        port: 3000,
        wecomWebhookUrl: "",
        wecomThresholdRho: 0.85,
        pushIntervalSeconds: 0,
      };
      expect(validateConfig(config)).toBe(false);
    });

    it("should return false for invalid URL", () => {
      const config: AppConfig = {
        golangEngineUrl: "not-a-valid-url",
        port: 3000,
        wecomWebhookUrl: "",
        wecomThresholdRho: 0.85,
        pushIntervalSeconds: 60,
      };
      expect(validateConfig(config)).toBe(false);
    });
  });
});