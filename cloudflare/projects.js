// The content of /projects: one JSON object, "projects", in the private bucket (binding MUSIC).
// This repo is public, so the names and the numbers are only there.
//   POST /projects/tree   { code }: gives the content, and a cookie for 30 days
//   GET  /projects/tree   the content, for a browser that has the cookie
// Same code, same count of tries and same long secret as the songs (music.js). The cookie is its own.
import { counted } from "./music.js";

export async function projects(request, env) {
  if (!env.MUSIC || !env.MUSIC_CODE || env.MUSIC_CODE.length < 4 || !env.MUSIC_KEY || env.MUSIC_KEY.length < 32) return say(503, { error: "closed" });
  const pass = await hash(env.MUSIC_KEY + ":" + env.MUSIC_CODE);
  const more = {};
  if (request.method === "POST") {
    if (!(await counted(env))) return say(429, { error: "wait" });
    const body = await request.json().catch(() => null);
    if ((await hash(env.MUSIC_KEY + ":" + String(body?.code || "").trim().toLowerCase())) !== pass) return say(403, { error: "code" });
    more["set-cookie"] = `projects=${pass}; Path=/projects/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict`;
  } else if (request.method === "GET") {
    const got = /(?:^|;\s*)projects=([0-9a-f]{64})(?:;|$)/.exec(request.headers.get("cookie") || "");
    if (!got || got[1] !== pass) return say(401, { error: "code" });
  } else return say(405, {});
  const o = await env.MUSIC.get("projects");
  return o ? new Response(o.body, { headers: { ...HEAD, ...more } }) : say(404, { error: "empty" });
}

const HEAD = { "content-type": "application/json", "cache-control": "no-store" };
function say(status, data) { return new Response(JSON.stringify(data), { status, headers: HEAD }); }
async function hash(s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("projects:" + s)))].map(b => b.toString(16).padStart(2, "0")).join(""); }
