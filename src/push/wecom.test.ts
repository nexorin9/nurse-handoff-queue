import { WeComWebhook } from "./wecom";
import { DeptMetrics } from "../types";

// Mock axios
jest.mock("axios", () => ({
  post: jest.fn(),
}));

import axios from "axios";

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("WeComWebhook", () => {
  let webhook: WeComWebhook;
  const mockMetrics: DeptMetrics = {
    deptId: "DEPT001",
    deptName: "心内科",
    avgQueueLength: 2.5,
    avgWaitTime: 180,
    utilization: 0.92,
    busyProbability: 0.3,
    arrivalRate: 0.01,
    serviceRate: 0.008,
    nurseCount: 3,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.WECOM_WEBHOOK_URL = "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-key";
    process.env.WECOM_THRESHOLD_RHO = "0.85";
    webhook = new WeComWebhook();
  });

  afterEach(() => {
    delete process.env.WECOM_WEBHOOK_URL;
    delete process.env.WECOM_THRESHOLD_RHO;
  });

  describe("shouldAlert", () => {
    it("should return true when utilization exceeds threshold", () => {
      expect(webhook.shouldAlert(mockMetrics)).toBe(true);
    });

    it("should return false when utilization is below threshold", () => {
      const lowMetrics = { ...mockMetrics, utilization: 0.7 };
      expect(webhook.shouldAlert(lowMetrics)).toBe(false);
    });

    it("should return false when utilization equals threshold", () => {
      const thresholdMetrics = { ...mockMetrics, utilization: 0.85 };
      expect(webhook.shouldAlert(thresholdMetrics)).toBe(false);
    });
  });

  describe("buildAlertMessage", () => {
    it("should build correct markdown message", () => {
      const message = webhook.buildAlertMessage(mockMetrics);

      expect(message.msgtype).toBe("markdown");
      expect(message.markdown?.content).toContain("心内科");
      expect(message.markdown?.content).toContain("DEPT001");
      expect(message.markdown?.content).toContain("92.0%");
      expect(message.markdown?.content).toContain("2.50");
      expect(message.markdown?.content).toContain("180.0");
    });

    it("should include urgent suggestion for very high utilization", () => {
      const criticalMetrics = { ...mockMetrics, utilization: 0.97 };
      const message = webhook.buildAlertMessage(criticalMetrics);

      expect(message.markdown?.content).toContain("紧急建议");
    });

    it("should include warning for high utilization", () => {
      const highMetrics = { ...mockMetrics, utilization: 0.91 };
      const message = webhook.buildAlertMessage(highMetrics);

      expect(message.markdown?.content).toContain("建议");
    });
  });

  describe("sendAlertCard", () => {
    it("should send alert via WeCom webhook", async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { errcode: 0 } });

      await webhook.sendAlertCard(mockMetrics);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-key",
        expect.objectContaining({ msgtype: "markdown" }),
        expect.objectContaining({ headers: { "Content-Type": "application/json" } })
      );
    });

    it("should throw on WeCom API error", async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { errcode: 40013, errmsg: "invalid agent" } });

      await expect(webhook.sendAlertCard(mockMetrics)).rejects.toThrow();
    });

    it("should handle network errors", async () => {
      mockedAxios.post.mockRejectedValueOnce(new Error("Network error"));

      await expect(webhook.sendAlertCard(mockMetrics)).rejects.toThrow("Network error");
    });
  });

  describe("dry-run mode", () => {
    it("should not make HTTP requests in dry-run mode", async () => {
      const dryRunWebhook = new WeComWebhook("https://fake.url", 0.85, true);
      const consoleSpy = jest.spyOn(console, "log").mockImplementation();

      await dryRunWebhook.sendAlertCard(mockMetrics);

      expect(mockedAxios.post).not.toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe("sendTestMessage", () => {
    it("should return true on successful test", async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { errcode: 0 } });

      const result = await webhook.sendTestMessage();

      expect(result).toBe(true);
    });

    it("should return false on API error", async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { errcode: 40013 } });

      const result = await webhook.sendTestMessage();

      expect(result).toBe(false);
    });
  });
});