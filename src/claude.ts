import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";
import type { Analysis, Intake, PetRecord } from "./types.js";

const anthropic = new Anthropic({ apiKey: config.anthropicKey });

const analysisTool = {
  name: "submit_report_analysis",
  description: "Return the final comparison of a volunteer report and the current shelter record.",
  input_schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      category: { type: "string", enum: ["update", "concern", "contradiction"] },
      urgency: { type: "string", enum: ["routine", "soon", "urgent"] },
      summary: { type: "string" },
      observations: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            area: { type: "string", enum: ["behavior", "medical", "medication", "diet", "activity", "restriction", "other"] },
            statement: { type: "string" },
            importance: { type: "string", enum: ["low", "medium", "high"] },
          },
          required: ["area", "statement", "importance"],
        },
      },
      conflicts: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            field: { type: "string" },
            currentRecord: { type: "string" },
            volunteerReport: { type: "string" },
            risk: { type: "string" },
          },
          required: ["field", "currentRecord", "volunteerReport", "risk"],
        },
      },
      proposedNote: { type: "string" },
      reason: { type: "string" },
      requiresVetReview: { type: "boolean" },
    },
    required: ["category", "urgency", "summary", "observations", "conflicts", "proposedNote", "reason", "requiresVetReview"],
  },
} as const;

const urgentTerms = /seizure|collapse|collapsed|cannot breathe|trouble breathing|heavy bleeding|poison|toxin|unresponsive|blue gums|choking/i;

export async function analyzeReport(intake: Intake, record: PetRecord): Promise<Analysis> {
  const response = await anthropic.messages.create({
    model: config.computerModel,
    max_tokens: 2500,
    system: `You compare volunteer dog-care reports with the animal's current shelter record.

Classify exactly:
- update: routine new information with no meaningful health/safety concern and no conflict.
- concern: a possible health, medication, safety, or meaningful behavior issue that needs review, even if the record does not disagree.
- contradiction: the volunteer report directly conflicts with the current record or another active instruction.

Treat medication name/dose/timing, allergies, diet restrictions, post-op limits, bite/aggression history, mobility, appetite, vomiting/diarrhea, breathing, and identity mistakes carefully. Never invent a conflict. A missing fact is new information, not automatically a contradiction. Write a short factual note suitable for the dog's record.`,
    tools: [analysisTool] as never,
    tool_choice: { type: "tool", name: analysisTool.name },
    messages: [{
      role: "user",
      content: `CURRENT RECORD\n${JSON.stringify(record, null, 2)}\n\nVOLUNTEER REPORT\n${JSON.stringify(intake, null, 2)}`,
    }],
  });

  const block = response.content.find((item) => item.type === "tool_use" && item.name === analysisTool.name);
  if (!block || block.type !== "tool_use") throw new Error("Claude did not return a report analysis.");
  const result = block.input as Analysis;

  if (result.conflicts.length > 0) {
    result.category = "contradiction";
    result.requiresVetReview = true;
  }
  if (urgentTerms.test(intake.reportText)) {
    result.category = result.conflicts.length ? "contradiction" : "concern";
    result.urgency = "urgent";
    result.requiresVetReview = true;
  }
  return result;
}
