import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const ALLOWED = ["https://openrate.email", "https://www.openrate.email"];
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin":
    origin && (ALLOWED.includes(origin) || origin.endsWith(".pages.dev")) ? origin : ALLOWED[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  Vary: "Origin",
});
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const http = httpRouter();

http.route({
  path: "/waitlist",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const headers = { ...cors(req.headers.get("Origin")), "Content-Type": "application/json" };
    let body: { email?: unknown; source?: unknown; referrer?: unknown };
    try { body = await req.json(); } catch { return new Response('{"error":"bad json"}', { status: 400, headers }); }
    const email = typeof body.email === "string" ? body.email.slice(0, 254) : "";
    if (!EMAIL.test(email)) return new Response('{"error":"invalid email"}', { status: 400, headers });
    const result = await ctx.runMutation(internal.waitlist.join, {
      email,
      source: typeof body.source === "string" ? body.source.slice(0, 100) : undefined,
      referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 500) : undefined,
    });
    return new Response(JSON.stringify(result), { status: 200, headers });
  }),
});

http.route({
  path: "/waitlist",
  method: "OPTIONS",
  handler: httpAction(async (_ctx, req) => new Response(null, { status: 204, headers: cors(req.headers.get("Origin")) })),
});

export default http;
