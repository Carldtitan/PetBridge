import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Report } from "./types.js";

const path = join(process.cwd(), ".petconnect", "reports.json");
let reports: Report[] = [];

if (existsSync(path)) {
  try {
    reports = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    reports = [];
  }
}

function persist() {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(reports, null, 2));
}

export function listReports() {
  return [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getReport(id: string) {
  return reports.find((report) => report.id === id);
}

export function createReport(report: Report) {
  reports.push(report);
  persist();
  return report;
}

export function updateReport(id: string, patch: Partial<Report>) {
  const report = getReport(id);
  if (!report) throw new Error("Report not found.");
  Object.assign(report, patch, { updatedAt: new Date().toISOString() });
  persist();
  return report;
}

export function resetReportsForTest() {
  reports = [];
  persist();
}
