import request from "supertest";
import { app } from "./server";

// Mock the queue engine client
jest.mock("./client", () => {
  return {
    QueueEngineClient: jest.fn().mockImplementation(() => ({
      callHealth: jest.fn().mockResolvedValue(true),
      callQueueEngine: jest.fn().mockImplementation((input: any) => {
        // Return mock metrics based on input
        return Promise.resolve({
          deptId: input.deptId,
          deptName: input.deptName || "Test Dept",
          avgQueueLength: 0.5,
          avgWaitTime: 120,
          utilization: 0.6,
          busyProbability: 0.3,
          arrivalRate: 0.01,
          serviceRate: 0.02,
          nurseCount: input.nurseCount || 2,
        });
      }),
    })),
    initQueueEngineClient: jest.fn(),
    getQueueEngineClient: jest.fn(),
  };
});

describe("Express API Server", () => {
  describe("GET /api/health", () => {
    it("should return health status", async () => {
      const response = await request(app).get("/api/health");
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("status", "ok");
      expect(response.body).toHaveProperty("timestamp");
      expect(response.body).toHaveProperty("golangEngine");
    });
  });

  describe("POST /api/dept-metrics", () => {
    it("should return metrics for valid input", async () => {
      const validInput = {
        deptId: "ICU-3",
        deptName: "ICU三病区",
        nurseCount: 2,
        events: [
          {
            arrivalTime: Date.now() - 600000,
            startTime: Date.now() - 500000,
            endTime: Date.now() - 400000,
            deptId: "ICU-3",
            nurseId: "N001",
          },
          {
            arrivalTime: Date.now() - 300000,
            startTime: Date.now() - 200000,
            endTime: Date.now() - 100000,
            deptId: "ICU-3",
            nurseId: "N002",
          },
        ],
      };

      const response = await request(app)
        .post("/api/dept-metrics")
        .send(validInput)
        .set("Content-Type", "application/json");

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("deptId", "ICU-3");
      expect(response.body).toHaveProperty("avgQueueLength");
      expect(response.body).toHaveProperty("avgWaitTime");
      expect(response.body).toHaveProperty("utilization");
    });

    it("should reject missing deptId", async () => {
      const invalidInput = {
        deptName: "ICU三病区",
        events: [],
      };

      const response = await request(app)
        .post("/api/dept-metrics")
        .send(invalidInput)
        .set("Content-Type", "application/json");

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error");
    });

    it("should reject missing events array", async () => {
      const invalidInput = {
        deptId: "ICU-3",
        deptName: "ICU三病区",
      };

      const response = await request(app)
        .post("/api/dept-metrics")
        .send(invalidInput)
        .set("Content-Type", "application/json");

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error");
    });

    it("should reject events with missing timestamps", async () => {
      const invalidInput = {
        deptId: "ICU-3",
        deptName: "ICU三病区",
        events: [
          {
            // missing arrivalTime, startTime, endTime
            deptId: "ICU-3",
            nurseId: "N001",
          },
        ],
      };

      const response = await request(app)
        .post("/api/dept-metrics")
        .send(invalidInput)
        .set("Content-Type", "application/json");

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/calculate-batch", () => {
    it("should return results for multiple departments", async () => {
      const batchInput = [
        {
          deptId: "ICU-3",
          deptName: "ICU三病区",
          nurseCount: 2,
          events: [
            {
              arrivalTime: Date.now() - 600000,
              startTime: Date.now() - 500000,
              endTime: Date.now() - 400000,
              deptId: "ICU-3",
              nurseId: "N001",
            },
          ],
        },
        {
          deptId: "NICU-2",
          deptName: "新生儿科二病区",
          nurseCount: 3,
          events: [
            {
              arrivalTime: Date.now() - 600000,
              startTime: Date.now() - 500000,
              endTime: Date.now() - 400000,
              deptId: "NICU-2",
              nurseId: "N002",
            },
          ],
        },
      ];

      const response = await request(app)
        .post("/api/calculate-batch")
        .send(batchInput)
        .set("Content-Type", "application/json");

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("results");
      expect(response.body).toHaveProperty("total", 2);
      expect(response.body).toHaveProperty("successful");
    });

    it("should reject empty array", async () => {
      const response = await request(app)
        .post("/api/calculate-batch")
        .send([])
        .set("Content-Type", "application/json");

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error");
    });
  });
});