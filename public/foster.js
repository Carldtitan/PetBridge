const byId = (id) => document.getElementById(id);
const petSelect = byId("pet-select");
const question = byId("question");
const sendButton = byId("send-question");
const refreshButton = byId("refresh-record");
const messages = byId("messages");
const sourceState = byId("source-state");
const sourceTitle = byId("source-title");
const sourceDot = byId("source-dot");
const mobileSource = byId("chat-source-mobile");
const chatPet = byId("chat-pet");
const conversations = new Map();
let busy = false;
let currentSource = null;
let demoMode = false;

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

function effectiveMode(source) {
  if ((source.mode === "live" || source.mode === "cache") && source.freshUntil && Date.now() >= new Date(source.freshUntil).getTime()) return "stale_cache";
  return source.mode;
}

function sourceLabel(source, compact = false) {
  const product = source.demo ? "PetPoint demo" : "PetPoint";
  const mode = effectiveMode(source);
  if (mode === "live") return compact ? `${product} checked live ${relativeTime(source.fetchedAt)}` : `Checked live ${relativeTime(source.fetchedAt)}`;
  if (mode === "cache") return compact ? `${product} cache · ${relativeTime(source.fetchedAt)}` : `Current cache · checked ${relativeTime(source.fetchedAt)}`;
  return compact ? `${product} needs refresh · ${relativeTime(source.fetchedAt)}` : `Needs refresh · checked ${relativeTime(source.fetchedAt)}`;
}

function renderSource(source) {
  sourceTitle.textContent = demoMode || source?.demo ? "PetPoint demo record" : "PetPoint record";
  sourceDot.className = "source-dot";
  mobileSource.className = "chat-source-mobile";
  if (!source) {
    sourceState.textContent = "Not checked yet";
    mobileSource.textContent = `${demoMode ? "PetPoint demo" : "PetPoint"} not checked`;
    return;
  }
  const mode = effectiveMode(source);
  sourceState.textContent = sourceLabel(source);
  mobileSource.textContent = sourceLabel(source, true);
  sourceDot.classList.add(mode === "stale_cache" ? "warn" : "ready");
  mobileSource.classList.add(mode === "stale_cache" ? "warn" : "ready");
}

function updateSource(source) {
  currentSource = source;
  renderSource(source);
}

function showSourceCheck() {
  currentSource = null;
  sourceState.textContent = "Checking record freshness…";
  sourceDot.className = "source-dot working";
  mobileSource.className = "chat-source-mobile working";
  mobileSource.textContent = `Checking ${demoMode ? "PetPoint demo" : "PetPoint"}…`;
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
    source.petSource = meta.source;
    renderAnswerSource(source, meta.source);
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

function renderAnswerSource(node, petSource) {
  const product = petSource.demo ? "PetPoint demo" : "PetPoint";
  const mode = effectiveMode(petSource);
  const label = mode === "live" ? `Live ${product} check` : mode === "cache" ? `Current ${product} cache` : `${product} check due for refresh`;
  node.textContent = `${label} · ${relativeTime(petSource.fetchedAt)}`;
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
  if (thread.length === 0) messages.replaceChildren();
  thread.push({ role: "user", content: cleanQuestion });
  conversations.set(pet.petId, thread);
  appendMessage("user", cleanQuestion);
  question.value = "";
  setBusy(true);
  showSourceCheck();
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
    sourceState.textContent = "Record check failed — try again";
    sourceDot.className = "source-dot warn";
    mobileSource.className = "chat-source-mobile warn";
    mobileSource.textContent = "PetPoint check failed — try again";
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
  showSourceCheck();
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
    mobileSource.className = "chat-source-mobile warn";
    mobileSource.textContent = "PetPoint check failed — try again";
    toast(error.message);
  } finally {
    setBusy(false);
  }
}

async function loadPets() {
  const errorState = byId("pet-load-error");
  errorState.hidden = true;
  petSelect.disabled = true;
  petSelect.replaceChildren(new Option("Loading animals…", ""));
  try {
    const data = await fetch("/api/pets").then((response) => response.json());
    if (!data.pets?.length) throw new Error(data.error || "No animals were found.");
    demoMode = data.demo === true;
    renderSource(currentSource);
    petSelect.replaceChildren(new Option("Choose an animal", ""));
    for (const pet of data.pets) {
      const option = new Option(`${pet.petName} · ${pet.petId}`, pet.petId);
      option.dataset.name = pet.petName;
      petSelect.add(option);
    }
    petSelect.disabled = false;
  } catch (error) {
    petSelect.replaceChildren(new Option("Animals unavailable", ""));
    errorState.hidden = false;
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
  if (selectedPet() && window.matchMedia("(max-width: 720px)").matches) {
    window.setTimeout(() => document.querySelector(".chat-surface").scrollIntoView({ behavior: "auto", block: "start" }), 80);
  } else {
    question.focus();
  }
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
byId("retry-pets").addEventListener("click", () => void loadPets());
document.querySelectorAll("[data-question]").forEach((button) => button.addEventListener("click", () => {
  if (!selectedPet()) return toast("Choose the animal staying with you first.");
  question.value = button.dataset.question;
  question.dispatchEvent(new Event("input"));
  if (window.matchMedia("(max-width: 720px)").matches) document.querySelector(".chat-surface").scrollIntoView({ behavior: "smooth", block: "start" });
  question.focus();
}));

void loadPets();
window.setInterval(() => {
  if (currentSource) renderSource(currentSource);
  document.querySelectorAll(".answer-source").forEach((node) => {
    if (node.petSource) renderAnswerSource(node, node.petSource);
  });
}, 15_000);
