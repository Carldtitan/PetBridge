import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { Hono, type Context } from "hono";
import { callbackUrl, config } from "./config.js";
import { listClonePets } from "./clone-pets.js";
import { addDemoNote, getDemoDog, listDemoDogs } from "./demo-clone.js";
import { beginMcpAuth, closeMcp, completeMcpAuth, mcpStatus, slackConnection } from "./mcp.js";
import { getReport, listReports } from "./store.js";
import { approveReport, normalizeIntake, rejectReport, startReport } from "./workflow.js";

const app = new Hono();
const publicFile = (name: string) => readFileSync(join(process.cwd(), "public", name), "utf8");
const petPointLocalUrl = process.env.PETPOINT_LOCAL_URL?.trim() || "http://127.0.0.1:5000";

async function proxyPetPoint(c: Context) {
  const incoming = new URL(c.req.url);
  const path = incoming.pathname.replace(/^\/petpoint/, "") || "/";
  const target = new URL(`${path}${incoming.search}`, petPointLocalUrl);
  const headers = new Headers(c.req.raw.headers);
  headers.delete("host");
  const method = c.req.method.toUpperCase();
  const upstream = await fetch(target, {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : await c.req.arrayBuffer(),
    redirect: "manual",
  });
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("content-length");
  responseHeaders.delete("content-encoding");
  const location = responseHeaders.get("location");
  if (location?.startsWith("/")) responseHeaders.set("location", `/petpoint${location}`);
  if (responseHeaders.get("content-type")?.includes("text/html")) {
    const html = (await upstream.text()).replace(/\b(href|src|action)="\/(?!petpoint\/)/g, '$1="/petpoint/');
    return new Response(html, { status: upstream.status, headers: responseHeaders });
  }
  return new Response(method === "HEAD" ? null : await upstream.arrayBuffer(), { status: upstream.status, headers: responseHeaders });
}

app.all("/petpoint", proxyPetPoint);
app.all("/petpoint/*", proxyPetPoint);

app.get("/", (c) => c.html(publicFile("dashboard.html")));
app.get("/intake", (c) => c.html(publicFile("intake.html")));
app.get("/favicon.ico", (c) => c.body(null, 204));
app.get("/styles.css", (c) => c.body(publicFile("styles.css"), 200, { "Content-Type": "text/css; charset=utf-8" }));
app.get("/dashboard.js", (c) => c.body(publicFile("dashboard.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));
app.get("/intake.js", (c) => c.body(publicFile("intake.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));
app.get("/demo-clone", (c) => c.html(publicFile("demo-clone.html")));
app.get("/demo-clone.js", (c) => c.body(publicFile("demo-clone.js"), 200, { "Content-Type": "text/javascript; charset=utf-8" }));

app.get("/api/health", async (c) => c.json({
  ok: true,
  name: "PetConnect",
  cloneUrl: "/petpoint",
  slackChannel: config.slackChannel,
  mcp: await mcpStatus(),
}));

app.get("/api/reports", (c) => c.json({ reports: listReports() }));
app.get("/api/pets", async (c) => {
  try { return c.json({ pets: await listClonePets() }); }
  catch (error) { return c.json({ pets: [], error: error instanceof Error ? error.message : String(error) }); }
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

export default app;

if (!process.env.VERCEL) {
  const server = serve({ fetch: app.fetch, port: config.port }, () => {
    console.log(`PetConnect running at http://127.0.0.1:${config.port}`);
    console.log(`MCP callback: ${callbackUrl}`);
  });

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, async () => {
      await closeMcp();
      server.close();
      process.exit(0);
    });
  }
}
