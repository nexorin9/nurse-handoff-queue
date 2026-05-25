import { QueueEngineClient, getQueueEngineClient } from "./client";

describe("QueueEngineClient", () => {
  const client = new QueueEngineClient({ baseUrl: "http://127.0.0.1:8080" });

  describe("constructor", () => {
    it("should set baseUrl without trailing slash", () => {
      const c = new QueueEngineClient({ baseUrl: "http://example.com/" });
      expect((c as any).baseUrl).toBe("http://example.com");
    });

    it("should use default timeout of 10000ms", () => {
      expect((client as any).timeout).toBe(10000);
    });

    it("should accept custom timeout", () => {
      const c = new QueueEngineClient({ baseUrl: "http://example.com", timeout: 5000 });
      expect((c as any).timeout).toBe(5000);
    });
  });

  describe("callHealth", () => {
    it("should return false when server is unreachable", async () => {
      const result = await client.callHealth();
      expect(result).toBe(false);
    });
  });
});

describe("getQueueEngineClient", () => {
  it("should return a client instance", () => {
    const c = getQueueEngineClient();
    expect(c).toBeInstanceOf(QueueEngineClient);
  });

  it("should return same instance on multiple calls", () => {
    const c1 = getQueueEngineClient();
    const c2 = getQueueEngineClient();
    expect(c1).toBe(c2);
  });
});