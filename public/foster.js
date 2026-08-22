const byId = (id) => document.getElementById(id);
const petSelect = byId("pet-select");
const question = byId("question");
const sendButton = byId("send-question");
const refreshButton = byId("refresh-record");
const messages = byId("messages");
const sourceState = byId("source-state");
const sourceDot = byId("source-dot");
const chatPet = byId("chat-pet");
const conversations = new Map();
let busy = false;

function selectedPet() {
  const option = petSelect.selectedOptions[0];
  return option?.value ? { petId: option.value, petName: option.dataset.name } : null;
}

function toast(text) {
  const node = byId("toast");
  node.textContent = text;
  node.classList.add("show");
  window.setTimeout(() => node.classList.remove("show"), 3200);
}

function relativeTime(timestamp) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(timestamp).getTime()) / 1000));
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"} ago`;
}

function updateSource(source) {
  sourceDot.className = "source-dot";
  if (!source) {
    sourceState.textContent = "Not checked yet";
    return;
  }
  if (source.mode === "live") sourceState.textContent = `Checked live ${relativeTime(source.fetchedAt)}`;
  else if (source.mode === "cache") sourceState.textContent = `Current cache · checked ${relativeTime(source.fetchedAt)}`;
  else sourceState.textContent = `Older copy · checked ${relativeTime(source.fetchedAt)}`;
  sourceDot.classList.add(source.mode === "stale_cache" ? "warn" : "ready");
}

function appendMessage(role, content, meta = {}) {
  const article = document.createElement("article");
  article.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;

  const label = document.createElement("div");
  label.className = "message-label";
  label.textContent = role === "user" ? "You" : "PetConnect";
  article.append(label);

  const body = document.createElement("div");
  body.className = "message-body";
  const paragraph = document.createElement("p");
  paragraph.textContent = content;
  body.append(paragraph);

  if (Array.isArray(meta.guidance) && meta.guidance.length) {
    const list = document.createElement("ul");
    for (const item of meta.guidance) {
      const li = document.createElement("li");
      li.textContent = item;
      list.append(li);
    }
    body.append(list);
  }

  if (meta.escalation && meta.escalation !== "none") {
    const callout = document.createElement("div");
    callout.className = `answer-alert ${meta.escalation}`;
    const strong = document.createElement("strong");
    strong.textContent = meta.escalation === "emergency" ? "Act now" : meta.escalation === "vet" ? "Veterinary check recommended" : "Confirm with shelter staff";
    const text = document.createElement("span");
    text.textContent = meta.escalationReason || "A person should confirm the next step.";
    callout.append(strong, text);
    body.append(callout);
  }

  if (meta.source) {
    const source = document.createElement("div");
    source.className = "answer-source";
    const mode = meta.source.mode === "live" ? "Live PetPoint check" : meta.source.mode === "cache" ? "Current PetPoint cache" : "Stale PetPoint fallback";
    source.textContent = `${mode} · ${relativeTime(meta.source.fetchedAt)}`;
    body.append(source);
    if (meta.source.warning) {
      const warning = document.createElement("p");
      warning.className = "source-warning";
      warning.textContent = meta.source.warning;
      body.append(warning);
    }
  }

  article.append(body);
  messages.append(article);
  messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
  return article;
}

function appendThinking() {
  const article = document.createElement("article");
  article.className = "message assistant-message thinking";
  article.innerHTML = '<div class="message-label">PetConnect</div><div class="message-body"><div class="thinking-row"><span></span><span></span><span></span><em>Checking the shelter record</em></div></div>';
  messages.append(article);
  messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
  return article;
}

function setBusy(value) {
  busy = value;
  petSelect.disabled = value;
  question.disabled = value || !selectedPet();
  sendButton.disabled = value || !selectedPet() || !question.value.trim();
  refreshButton.disabled = value || !selectedPet();
  document.body.classList.toggle("chat-busy", value);
}

function resetConversation() {
  const pet = selectedPet();
  messages.replaceChildren();
  updateSource(null);
  if (!pet) return;
  chatPet.textContent = `${pet.petName} · ${pet.petId}`;
  appendMessage("assistant", `I’m ready to help with ${pet.petName}. Ask a question and I’ll check the shelter record before answering.`);
  const saved = conversations.get(pet.petId) || [];
  for (const turn of saved) appendMessage(turn.role, turn.content, turn.meta);
  void loadCacheStatus(pet);
}

async function loadCacheStatus(pet) {
  const params = new URLSearchParams({ petName: pet.petName, petId: pet.petId });
  const data = await fetch(`/api/pet-records/status?${params}`).then((response) => response.json()).catch(() => null);
  if (selectedPet()?.petId === pet.petId) updateSource(data?.source ?? null);
}

async function ask(text) {
  const pet = selectedPet();
  if (!pet || !text.trim() || busy) return;
  const cleanQuestion = text.trim();
  const history = (conversations.get(pet.petId) || []).slice(-8).map(({ role, content }) => ({ role, content }));
  const thread = conversations.get(pet.petId) || [];
  thread.push({ role: "user", content: cleanQuestion });
  conversations.set(pet.petId, thread);
  appendMessage("user", cleanQuestion);
  question.value = "";
  setBusy(true);
  const thinking = appendThinking();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...pet, question: cleanQuestion, history }),
    });
    const data = await response.json();
    thinking.remove();
    if (!response.ok) throw new Error(data.error || "The care assistant could not answer.");
    const meta = { ...data.answer, source: data.source };
    appendMessage("assistant", data.answer.answer, meta);
    thread.push({ role: "assistant", content: data.answer.answer, meta });
    updateSource(data.source);
  } catch (error) {
    thinking.remove();
    appendMessage("assistant", `${error.message} Please try again, or contact your foster coordinator if the question is time-sensitive.`, { escalation: "shelter", escalationReason: "The shelter record could not be checked." });
  } finally {
    setBusy(false);
    question.focus();
  }
}

async function refreshRecord() {
  const pet = selectedPet();
  if (!pet || busy) return;
  setBusy(true);
  sourceState.textContent = "Opening PetPoint…";
  sourceDot.className = "source-dot working";
  try {
    const response = await fetch("/api/pet-records/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pet),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "PetPoint could not be refreshed.");
    updateSource(data.source);
    toast(`${pet.petName}'s record is up to date.`);
  } catch (error) {
    sourceDot.className = "source-dot warn";
    sourceState.textContent = "Check failed — try again";
    toast(error.message);
  } finally {
    setBusy(false);
  }
}

async function loadPets() {
  try {
    const data = await fetch("/api/pets").then((response) => response.json());
    if (!data.pets?.length) throw new Error(data.error || "No animals were found.");
    petSelect.replaceChildren(new Option("Choose an animal", ""));
    for (const pet of data.pets) {
      const option = new Option(`${pet.petName} · ${pet.petId}`, pet.petId);
      option.dataset.name = pet.petName;
      petSelect.add(option);
    }
    petSelect.disabled = false;
  } catch (error) {
    petSelect.replaceChildren(new Option("Animals unavailable", ""));
    toast(error.message);
  }
}

byId("chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  void ask(question.value);
});
petSelect.addEventListener("change", () => {
  setBusy(false);
  resetConversation();
  question.focus();
});
question.addEventListener("input", () => {
  question.style.height = "auto";
  question.style.height = `${Math.min(140, question.scrollHeight)}px`;
  sendButton.disabled = busy || !selectedPet() || !question.value.trim();
});
question.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    byId("chat-form").requestSubmit();
  }
});
refreshButton.addEventListener("click", () => void refreshRecord());
document.querySelectorAll("[data-question]").forEach((button) => button.addEventListener("click", () => {
  if (!selectedPet()) return toast("Choose the animal staying with you first.");
  question.value = button.dataset.question;
  question.dispatchEvent(new Event("input"));
  question.focus();
}));

void loadPets();
