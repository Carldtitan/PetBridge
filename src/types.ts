export type Category = "update" | "concern" | "contradiction";
export type ReportStatus =
  | "reading_record"
  | "analyzing"
  | "awaiting_review"
  | "updating_record"
  | "completed"
  | "rejected"
  | "failed";

export type Observation = {
  area: "behavior" | "medical" | "medication" | "diet" | "activity" | "restriction" | "other";
  statement: string;
  importance: "low" | "medium" | "high";
};

export type Conflict = {
  field: string;
  currentRecord: string;
  volunteerReport: string;
  risk: string;
};

export type PetRecord = {
  petId: string;
  petName: string;
  demographics?: Record<string, unknown>;
  medical?: string[];
  medications?: string[];
  behavior?: string[];
  diet?: string[];
  restrictions?: string[];
  recentNotes?: string[];
  rawSummary?: string;
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type FosterEscalation = "none" | "shelter" | "vet" | "emergency";

export type FosterAnswer = {
  answer: string;
  guidance: string[];
  recordFacts: string[];
  escalation: FosterEscalation;
  escalationReason: string;
};

export type PetRecordSource = {
  system: "PetPoint";
  demo: boolean;
  mode: "live" | "cache" | "stale_cache";
  fetchedAt: string;
  freshUntil: string;
  ageMs: number;
  nextRefreshAt: string;
  warning?: string;
};

export type Analysis = {
  category: Category;
  urgency: "routine" | "soon" | "urgent";
  summary: string;
  observations: Observation[];
  conflicts: Conflict[];
  proposedNote: string;
  reason: string;
  requiresVetReview: boolean;
};

export type Intake = {
  petId?: string;
  petName: string;
  volunteerName: string;
  occurredAt: string;
  activityType: "Walk" | "Play & Enrichment" | "Grooming" | "Training" | "Just fed" | "Other";
  overallRating: "Great" | "Okay" | "Some concerns" | "Urgent";
  energy: "Low" | "Normal" | "High";
  additionalNotes?: string;
  concerns: string[];
  concernDescription?: string;
  vetTiming?: "Yes, urgent" | "Can wait" | "Not sure";
  otherConcern?: string;
  reportText: string;
};

export type Report = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: ReportStatus;
  intake: Intake;
  currentRecord?: PetRecord;
  analysis?: Analysis;
  slack?: { sent: boolean; detail: string; sentAt?: string };
  approval?: { decision: "approved" | "rejected"; reviewer: string; at: string };
  computerUpdate?: { success: boolean; detail: string; at: string };
  error?: string;
};
