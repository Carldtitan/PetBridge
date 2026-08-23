import { randomUUID } from "node:crypto";
import { analyzeReport } from "./claude.js";
import { readPetRecord, writeApprovedSubmission } from "./computer-use.js";
import { sendSlack } from "./mcp.js";
import { createReport, getReport, updateReport } from "./store.js";
import type { Analysis, Intake, Report } from "./types.js";

function clean(value: unknown, max: number) {
  return String(value ?? "").replace(/\0/g, "").trim().slice(0, max);
}

export function normalizeIntake(body: Record<string, unknown>): Intake {
  const concernInput = Array.isArray(body.concerns) ? body.concerns : body.concerns ? [body.concerns] : [];
  const concerns = concernInput.map((item) => clean(item, 120)).filter(Boolean).slice(0, 20);
  const activityType = clean(body.activityType, 40) as Intake["activityType"];
  const overallRating = clean(body.overallRating, 40) as Intake["overallRating"];
  const energy = clean(body.energy, 20) as Intake["energy"];
  const allowedActivities = ["Walk", "Play & Enrichment", "Grooming", "Training", "Just fed", "Other"];
  const allowedRatings = ["Great", "Okay", "Some concerns", "Urgent"];
  const allowedEnergy = ["Low", "Normal", "High"];
  if (!allowedActivities.includes(activityType)) throw new Error("Choose what you did today.");
  if (!allowedRatings.includes(overallRating)) throw new Error("Choose an overall rating.");
  if (!allowedEnergy.includes(energy)) throw new Error("Choose an energy level.");
  const concernFlagged = overallRating === "Some concerns" || overallRating === "Urgent";
  const concernDescription = clean(body.concernDescription, 4000) || undefined;
  const vetTiming = clean(body.vetTiming, 40) as Intake["vetTiming"];
  const allowedVetTiming = ["Yes, urgent", "Can wait", "Not sure"];
  if (concernFlagged && concerns.length > 0 && !concernDescription) {
    throw new Error("Describe what happened for the concern you selected.");
  }
  if (concernFlagged && !allowedVetTiming.includes(vetTiming ?? "")) {
    throw new Error("Choose whether a vet needs to look today.");
  }

  const intake: Intake = {
    petId: clean(body.petId, 80) || undefined,
    petName: clean(body.petName, 100),
    volunteerName: clean(body.volunteerName, 120),
    occurredAt: clean(body.occurredAt, 40) || new Date().toISOString(),
    activityType,
    overallRating,
    energy,
    additionalNotes: clean(body.additionalNotes, 2000) || undefined,
    concerns: concernFlagged ? concerns : [],
    concernDescription: concernFlagged ? concernDescription : undefined,
    vetTiming: concernFlagged ? vetTiming : undefined,
    otherConcern: concernFlagged ? clean(body.otherConcern, 500) || undefined : undefined,
    reportText: "",
  };
  if (!intake.petName) throw new Error("Pet name is required.");
  if (!intake.volunteerName) throw new Error("Volunteer name is required.");
  intake.reportText = intakeNarrative(intake);
  return intake;
}

export function intakeNarrative(intake: Intake) {
  const lines = [
    `Volunteer check-in for ${intake.petName}`,
    `Volunteer: ${intake.volunteerName}`,
    `Activity: ${intake.activityType}`,
    `Overall: ${intake.overallRating}`,
    `Energy: ${intake.energy}`,
    `Additional notes: ${intake.additionalNotes || "None"}`,
  ];
  if (intake.overallRating === "Some concerns" || intake.overallRating === "Urgent") {
    lines.push(
      `Observed concerns: ${[...intake.concerns, intake.otherConcern].filter(Boolean).join(", ") || "Unspecified"}`,
      `What happened: ${intake.concernDescription || "No description provided"}`,
      `Vet timing: ${intake.vetTiming || "Not sure"}`,
    );
  }
  return lines.join("\n");
}

export function startReport(intake: Intake) {
  const now = new Date().toISOString();
  const report: Report = {
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
    status: "reading_record",
    intake,
  };
  createReport(report);
  void processReport(report.id);
  return report;
}

function slackAnalysis(report: Report, analysis: Analysis) {
  const icon = analysis.category === "update" ? "🟢" : analysis.category === "concern" ? "🟠" : "🔴";
  const title = analysis.category.toUpperCase();
  const conflicts = analysis.conflicts.length
    ? `\n*Conflicts:*\n${analysis.conflicts.map((item) => `• ${item.field}: record says “${item.currentRecord}”; volunteer says “${item.volunteerReport}”`).join("\n")}`
    : "";
  const action = analysis.requiresVetReview ? "*Action:* Veterinary review required before the record changes." : "*Action:* Staff approval required before the record changes.";
  return `${icon} *PetConnect ${title} — ${report.intake.petName}*\n${analysis.summary}${conflicts}\n${action}\n_Report ${report.id.slice(0, 8)} • ${report.intake.volunteerName}_`;
}

async function processReport(id: string) {
  try {
    const report = getReport(id);
    if (!report) return;
    const currentRecord = await readPetRecord(report.intake.petName, report.intake.petId, report.intake.reportText);
    updateReport(id, { currentRecord, status: "analyzing" });
    const analysis = await analyzeReport(report.intake, currentRecord);
    const updated = updateReport(id, { analysis, status: "awaiting_review" });
    try {
      const slack = await sendSlack(slackAnalysis(updated, analysis));
      updateReport(id, { slack: { sent: slack.ok, detail: slack.authUrl ?? slack.detail, sentAt: slack.ok ? new Date().toISOString() : undefined } });
    } catch (error) {
      updateReport(id, { slack: { sent: false, detail: error instanceof Error ? error.message : String(error) } });
    }
  } catch (error) {
    updateReport(id, { status: "failed", error: error instanceof Error ? error.message : String(error) });
  }
}

export function approveReport(id: string, reviewer: string) {
  const report = getReport(id);
  if (!report) throw new Error("Report not found.");
  if (report.status !== "awaiting_review" || !report.analysis) throw new Error("This report is not ready for approval.");
  updateReport(id, {
    status: "updating_record",
    approval: { decision: "approved", reviewer: clean(reviewer, 120) || "Shelter staff", at: new Date().toISOString() },
  });
  void applyApprovedReport(id);
  return getReport(id)!;
}

async function applyApprovedReport(id: string) {
  const report = getReport(id);
  if (!report?.analysis) return;
  try {
    const result = await writeApprovedSubmission(report.intake);
    updateReport(id, {
      status: result.success ? "completed" : "failed",
      computerUpdate: { ...result, at: new Date().toISOString() },
      error: result.success ? undefined : result.detail,
    });
    const icon = result.success ? "✅" : "❌";
    await sendSlack(`${icon} *PetConnect record update — ${report.intake.petName}*\n${result.detail}\n_Approved by ${report.approval?.reviewer ?? "staff"} • Report ${id.slice(0, 8)}_`).catch(() => {});
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    updateReport(id, { status: "failed", computerUpdate: { success: false, detail, at: new Date().toISOString() }, error: detail });
  }
}

export async function rejectReport(id: string, reviewer: string) {
  const report = getReport(id);
  if (!report) throw new Error("Report not found.");
  if (report.status !== "awaiting_review") throw new Error("This report is not ready for review.");
  const updated = updateReport(id, {
    status: "rejected",
    approval: { decision: "rejected", reviewer: clean(reviewer, 120) || "Shelter staff", at: new Date().toISOString() },
  });
  await sendSlack(`⛔ *PetConnect update rejected — ${report.intake.petName}*\nNo record was changed.\n_Reviewed by ${updated.approval?.reviewer} • Report ${id.slice(0, 8)}_`).catch(() => {});
  return updated;
}
