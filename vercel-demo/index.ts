import { Hono } from "hono";

const upstreamOrigin = "https://collapse-applied-huskiness.ngrok-free.dev";
const app = new Hono();

app.all("*", async (c) => {
  const incoming = new URL(c.req.url);
  const target = new URL(`${incoming.pathname}${incoming.search}`, upstreamOrigin);
  const requestHeaders = new Headers(c.req.raw.headers);
  requestHeaders.delete("host");
  requestHeaders.set("ngrok-skip-browser-warning", "true");

  const method = c.req.method.toUpperCase();
  const upstream = await fetch(target, {
    method,
    headers: requestHeaders,
    body: method === "GET" || method === "HEAD" ? undefined : await c.req.arrayBuffer(),
    redirect: "manual",
  });

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("content-length");
  responseHeaders.delete("content-encoding");
  const location = responseHeaders.get("location");
  if (location?.startsWith(upstreamOrigin)) {
    responseHeaders.set("location", `${incoming.origin}${location.slice(upstreamOrigin.length)}`);
  }

  return new Response(method === "HEAD" ? null : await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  });
});

export default app;
