import { HandoffEvent, DeptInput, DeptMetrics } from "./index";

describe("TypeScript Types", () => {
  describe("HandoffEvent", () => {
    it("should accept valid handoff event", () => {
      const event: HandoffEvent = {
        arrivalTime: Date.now(),
        startTime: Date.now() + 60000,
        endTime: Date.now() + 180000,
        deptId: "ICU-1",
        nurseId: "N001",
      };
      expect(event.deptId).toBe("ICU-1");
      expect(event.nurseId).toBe("N001");
    });
  });

  describe("DeptInput", () => {
    it("should accept valid dept input", () => {
      const input: DeptInput = {
        deptId: "ICU-1",
        deptName: "重症监护室",
        events: [],
        nurseCount: 3,
      };
      expect(input.deptId).toBe("ICU-1");
      expect(input.nurseCount).toBe(3);
    });
  });

  describe("DeptMetrics", () => {
    it("should accept valid dept metrics", () => {
      const metrics: DeptMetrics = {
        deptId: "ICU-1",
        deptName: "重症监护室",
        avgQueueLength: 2.5,
        avgWaitTime: 120,
        utilization: 0.75,
        busyProbability: 0.3,
        arrivalRate: 0.1,
        serviceRate: 0.15,
        nurseCount: 3,
      };
      expect(metrics.utilization).toBe(0.75);
      expect(metrics.avgQueueLength).toBe(2.5);
    });
  });
});