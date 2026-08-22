import { answerFosterQuestion } from "./claude.js";
import { getPetPointCacheStatus, getPetPointRecord } from "./petpoint-cache.js";
import type { ChatTurn } from "./types.js";

type ChatRequest = {
  petId?: string;
  petName: string;
  question: string;
  history: ChatTurn[];
  forceRefresh: boolean;
};

const emergencyTerms = /seizure|collapse|collapsed|cannot breathe|trouble breathing|heavy bleeding|uncontrolled bleeding|poison|toxin|unresponsive|blue gums|pale gums|choking/i;

function clean(value: unknown, max: number) {
  return String(value ?? "").replace(/\0/g, "").trim().slice(0, max);
}

export function normalizeChatRequest(body: Record<string, unknown>): ChatRequest {
  const petName = clean(body.petName, 100);
  const petId = clean(body.petId, 80) || undefined;
  const question = clean(body.question, 2000);
  if (!petName) throw new Error("Choose the animal you are caring for.");
  if (!question) throw new Error("Ask a care question first.");

  const history = Array.isArray(body.history)
    ? body.history.slice(-8).flatMap((turn): ChatTurn[] => {
      if (!turn || typeof turn !== "object") return [];
      const candidate = turn as Record<string, unknown>;
      if (candidate.role !== "user" && candidate.role !== "assistant") return [];
      const content = clean(candidate.content, 1600);
      return content ? [{ role: candidate.role, content }] : [];
    })
    : [];

  return { petName, petId, question, history, forceRefresh: body.forceRefresh === true };
}

export async function askFosterAssistant(request: ChatRequest) {
  if (emergencyTerms.test(request.question)) {
    return {
      pet: { petId: request.petId, petName: request.petName },
      answer: {
        answer: `This may be an emergency for ${request.petName}. I am not waiting to check PetPoint: call an emergency veterinarian now, then contact the shelter's emergency line. Do not wait for chat or office hours.`,
        guidance: [
          "Keep them as calm and still as you safely can.",
          "Do not give food, water, or medication unless the emergency veterinarian tells you to.",
          "Bring the shelter's care paperwork and medication list if you travel to a clinic.",
        ],
        recordFacts: [],
        escalation: "emergency" as const,
        escalationReason: "The question describes a symptom that may need immediate emergency care.",
      },
      source: getPetPointCacheStatus(request.petName, request.petId),
    };
  }
  const { record, source } = await getPetPointRecord(
    request.petName,
    request.petId,
    request.question,
    request.forceRefresh,
  );
  const answer = await answerFosterQuestion(request.question, record, request.history);
  return {
    pet: { petId: record.petId || request.petId, petName: record.petName || request.petName },
    answer,
    source,
  };
}
