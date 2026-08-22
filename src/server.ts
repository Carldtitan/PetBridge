import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { callbackUrl, config } from "./config.js";
import { askFosterAssistant, normalizeChatRequest } from "./chat.js";
import { listClonePets } from "./clone-pets.js";
import { addDemoNote, getDemoDog, listDemoDogs } from "./demo-clone.js";
import { beginMcpAuth, closeMcp, completeMcpAuth, mcpStatus, slackConnection } from "./mcp.js";
import { getPetPointCacheStatus, getPetPointRecord, startPetPointRefreshScheduler } from "./petpoint-cache.js";
import { getReport, listReports } from "./store.js";
import { approveReport, normalizeIntake, rejectReport, startReport } from "./workflow.js";

const app = new Hono();
const publicFile = (name: string) => readFileSync(join(process.cwd(), "public", name), "utf8");
const publicAsset = (name: string) => readFileSync(join(process.cwd(), "public", name));

app.get("/", (c) => c.html(publicFile("dashboard.html")));
app.get("/intake", (c) => c.html(publicFile("intake.html")));
app.get("/foster", (c) => c.html(publicFile("foster.html")));
app.get("/favicon.ico", (c) => c.body(null, 204));
app.get("/styles.css", (c) => c.body(publicFile("styles.css"), 200, { "Content-Type": "text/css; charset=utf-8" }));
app.get("/dashboard.js", (c) => c.body(publicFile("dashboard.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));
app.get("/intake.js", (c) => c.body(publicFile("intake.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));
app.get("/foster.js", (c) => c.body(publicFile("foster.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));
app.get("/fonts/newsreader-latin-400.woff2", (c) => c.body(publicAsset("fonts/newsreader-latin-400.woff2") as never, 200, { "Content-Type": "font/woff2", "Cache-Control": "public, max-age=31536000, immutable" }));
app.get("/fonts/newsreader-latin-600.woff2", (c) => c.body(publicAsset("fonts/newsreader-latin-600.woff2") as never, 200, { "Content-Type": "font/woff2", "Cache-Control": "public, max-age=31536000, immutable" }));
app.get("/demo-clone", (c) => c.html(publicFile("demo-clone.html")));
app.get("/demo-clone.js", (c) => c.body(publicFile("demo-clone.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));

app.get("/api/health", async (c) => c.json({
  ok: true,
  name: "PetConnect",
  cloneUrl: config.cloneUrl,
  petPointDemoMode: config.petPointDemoMode,
  slackChannel: config.slackChannel,
  mcp: await mcpStatus(),
}));

app.get("/api/reports", (c) => c.json({ reports: listReports() }));
app.get("/api/pets", async (c) => {
  try { return c.json({ pets: await listClonePets(), demo: config.petPointDemoMode }); }
  catch (error) { return c.json({ pets: [], demo: config.petPointDemoMode, error: error instanceof Error ? error.message : String(error) }); }
});
app.post("/api/chat", async (c) => {
  try {
    const request = normalizeChatRequest(await c.req.json());
    return c.json(await askFosterAssistant(request));
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});
app.post("/api/pet-records/refresh", async (c) => {
  try {
    const body = await c.req.json() as { petName?: unknown; petId?: unknown };
    const petName = String(body.petName ?? "").trim().slice(0, 100);
    const petId = String(body.petId ?? "").trim().slice(0, 80) || undefined;
    if (!petName) throw new Error("Choose an animal before checking PetPoint.");
    const result = await getPetPointRecord(petName, petId, "Manual foster-family freshness check", true);
    return c.json({ pet: { petName: result.record.petName, petId: result.record.petId }, source: result.source });
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});
app.get("/api/pet-records/status", (c) => {
  const petName = c.req.query("petName")?.trim() ?? "";
  const petId = c.req.query("petId")?.trim() || undefined;
  if (!petName) return c.json({ error: "petName is required." }, 400);
  return c.json({ source: getPetPointCacheStatus(petName, petId) });
});
app.get("/api/reports/:id", (c) => {
  const report = getReport(c.req.param("id"));
  return report ? c.json(report) : c.json({ error: "Report not found." }, 404);
});

app.post("/api/reports", async (c) => {
  try {
    const intake = normalizeIntake(await c.req.json());
    return c.json(startReport(intake), 202);
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});

app.post("/api/reports/:id/approve", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({})) as { reviewer?: string };
    return c.json(approveReport(c.req.param("id"), body.reviewer ?? "Shelter staff"), 202);
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});

app.post("/api/reports/:id/reject", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({})) as { reviewer?: string };
    return c.json(await rejectReport(c.req.param("id"), body.reviewer ?? "Shelter staff"));
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});

app.get("/api/mcp/status", async (c) => c.json(await mcpStatus()));
app.post("/api/mcp/authorize", async (c) => {
  try { return c.json({ url: await beginMcpAuth() }); }
  catch (error) { return c.json({ error: error instanceof Error ? error.message : String(error) }, 400); }
});
app.get("/oauth/callback", async (c) => {
  try {
    await completeMcpAuth(new URL(c.req.url).searchParams);
    return c.html("<title>PetConnect connected</title><body style='font:18px system-ui;padding:3rem'>PetConnect is connected to Arcade. You can close this tab.</body>");
  } catch (error) {
    return c.html(`<title>Connection failed</title><body style='font:18px system-ui;padding:3rem'>${error instanceof Error ? error.message : String(error)}</body>`, 400);
  }
});
app.post("/api/slack/connect", async (c) => {
  try { return c.json(await slackConnection()); }
  catch (error) { return c.json({ error: error instanceof Error ? error.message : String(error) }, 400); }
});

app.get("/api/demo-clone/dogs", (c) => c.json({ dogs: listDemoDogs() }));
app.get("/api/demo-clone/dogs/:id", (c) => {
  const dog = getDemoDog(c.req.param("id"));
  return dog ? c.json(dog) : c.json({ error: "Animal not found." }, 404);
});
app.post("/api/demo-clone/dogs/:id/notes", async (c) => {
  try {
    const body = await c.req.json() as { text?: string };
    if (!body.text?.trim()) return c.json({ error: "Note is required." }, 400);
    return c.json(addDemoNote(c.req.param("id"), body.text));
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});

const server = serve({ fetch: app.fetch, port: config.port }, () => {
  console.log(`PetConnect running at http://127.0.0.1:${config.port}`);
  console.log(`MCP callback: ${callbackUrl}`);
});
const stopPetPointRefresh = startPetPointRefreshScheduler();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    stopPetPointRefresh();
    await closeMcp();
    server.close();
    process.exit(0);
  });
}
