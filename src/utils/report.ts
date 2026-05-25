import * as fs from "fs";
import * as path from "path";
import { DeptMetrics } from "../types";

const TEMPLATE_PATH = path.join(__dirname, "..", "..", "templates", "report-template.html");

/**
 * Renders an HTML report from department metrics data
 */
export function generateReport(metrics: DeptMetrics[]): string {
  // Read template
  let template: string;
  try {
    template = fs.readFileSync(TEMPLATE_PATH, "utf-8");
  } catch (err) {
    throw new Error(`Failed to read report template: ${TEMPLATE_PATH}`);
  }

  // Serialize data as JSON (handle special characters for HTML embedding)
  const serializedData = JSON.stringify(metrics).replace(/'/g, "\\'");

  // Replace placeholder with actual data
  const html = template.replace("{{DATA_PLACEHOLDER}}", serializedData);

  return html;
}

/**
 * Renders a printable report and optionally saves to file
 */
export async function renderPrintableReport(
  metrics: DeptMetrics[],
  outputPath?: string
): Promise<string> {
  const html = generateReport(metrics);

  if (outputPath) {
    fs.writeFileSync(outputPath, html, "utf-8");
  }

  return html;
}