// TypeScript interfaces for Nurse Handoff Queue system

export interface HandoffEvent {
  /** 接班护士到达时间（Unix timestamp ms）*/
  arrivalTime: number;
  /** 开始交班时间（Unix timestamp ms）*/
  startTime: number;
  /** 交班完成时间（Unix timestamp ms）*/
  endTime: number;
  /** 病区ID */
  deptId: string;
  /** 护士ID */
  nurseId: string;
}

export interface DeptInput {
  /** 病区ID */
  deptId: string;
  /** 病区名称 */
  deptName: string;
  /** 交班事件列表 */
  events: HandoffEvent[];
  /** 护士数量（服务台数量 c）*/
  nurseCount: number;
}

export interface DeptMetrics {
  /** 病区ID */
  deptId: string;
  /** 病区名称 */
  deptName: string;
  /** 平均队长 Lq */
  avgQueueLength: number;
  /** 平均等待时长 Wq（秒）*/
  avgWaitTime: number;
  /** 护士利用率 ρ（0-1）*/
  utilization: number;
  /** 系统繁忙概率 P0 */
  busyProbability: number;
  /** 到达率 λ（人/秒）*/
  arrivalRate: number;
  /** 服务率 μ（人/秒）*/
  serviceRate: number;
  /** 护士数量 */
  nurseCount: number;
}

export interface AppConfig {
  golangEngineUrl: string;
  port: number;
  wecomWebhookUrl: string;
  wecomThresholdRho: number;
  pushIntervalSeconds: number;
}

export interface WeComMessage {
  msgtype: "markdown" | "text" | "news";
  markdown?: {
    content: string;
  };
  text?: {
    content: string;
  };
}

export interface AlertRecord {
  deptId: string;
  deptName: string;
  utilization: number;
  avgQueueLength: number;
  avgWaitTime: number;
  timestamp: number;
}