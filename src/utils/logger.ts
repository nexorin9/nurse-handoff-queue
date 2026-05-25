import fs from "fs";

export type LogLevel = "info" | "warn" | "error" | "debug";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: unknown;
}

class Logger {
  private logFile: string;
  private enableFile: boolean;

  constructor(logFile: string = "logs/app.log", enableFile: boolean = true) {
    this.logFile = logFile;
    this.enableFile = enableFile;
    if (this.enableFile) {
      const dir = logFile.substring(0, logFile.lastIndexOf("/"));
      if (dir && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
  }

  private formatMessage(level: LogLevel, message: string, data?: unknown): string {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(data !== undefined && { data }),
    };
    return `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}${
      data !== undefined ? ` ${JSON.stringify(data)}` : ""
    }`;
  }

  private write(entry: LogEntry): void {
    const line = this.formatMessage(entry.level, entry.message, entry.data);
    console.log(line);
    if (this.enableFile) {
      fs.appendFileSync(this.logFile, line + "\n");
    }
  }

  info(message: string, data?: unknown): void {
    this.write({ timestamp: new Date().toISOString(), level: "info", message, data });
  }

  warn(message: string, data?: unknown): void {
    this.write({ timestamp: new Date().toISOString(), level: "warn", message, data });
  }

  error(message: string, data?: unknown): void {
    this.write({ timestamp: new Date().toISOString(), level: "error", message, data });
  }

  debug(message: string, data?: unknown): void {
    this.write({ timestamp: new Date().toISOString(), level: "debug", message, data });
  }
}

export const logger = new Logger();

export default logger;