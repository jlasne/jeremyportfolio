// The private content of /projects and /city: one JSON object each in the private bucket (binding MUSIC).
// This repo is public, so the names and the numbers are only there.
//   POST /projects/tree   { code }: gives the content, and a cookie for 30 days
//   GET  /projects/tree   the content, for a browser that has the cookie
//   POST and GET /city/data   the same for the town. PUT saves a new list, and keeps the one before it in "city.before"
// Same code, same count of tries and same long secret as the songs (music.js). Each page has its own cookie.
import { counted } from "./music.js";

const DOORS = { "/projects/tree": { name: "projects", path: "/projects/" }, "/city/data": { name: "city", path: "/city/", write: true } }, MOST = 2e6;
export const isPrivate = path => path in DOORS;

export async function projects(request, env) {
  if (!env.MUSIC || !env.MUSIC_CODE || env.MUSIC_CODE.length < 4 || !env.MUSIC_KEY || env.MUSIC_KEY.length < 32) return say(503, { error: "closed" });
  const door = DOORS[new URL(request.url).pathname], pass = await hash(door.name, env.MUSIC_KEY + ":" + env.MUSIC_CODE);
  const more = {}, method = request.method;
  if (method === "POST") {
    if (!(await counted(env))) return say(429, { error: "wait" });
    const body = await request.json().catch(() => null);
    if ((await hash(door.name, env.MUSIC_KEY + ":" + String(body?.code || "").trim().toLowerCase())) !== pass) return say(403, { error: "code" });
    more["set-cookie"] = `${door.name}=${pass}; Path=${door.path}; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict`;
  } else if (method === "GET" || (method === "PUT" && door.write)) {
    const got = new RegExp(`(?:^|;\\s*)${door.name}=([0-9a-f]{64})(?:;|$)`).exec(request.headers.get("cookie") || "");
    if (!got || got[1] !== pass) return say(401, { error: "code" });
  } else return say(405, {});
  if (method === "PUT") return save(request, env, door);
  const o = await env.MUSIC.get(door.name);
  return o ? new Response(o.body, { headers: { ...HEAD, ...more } }) : say(404, { error: "empty" });
}
async function save(request, env, door) {
  if (+request.headers.get("content-length") > MOST) return say(413, { error: "long" });
  const text = await request.text(), d = text.length <= MOST ? await new Response(text).json().catch(() => null) : null, named = a => Array.isArray(a) && a.length <= 60 && a.every(o => o && typeof o.name === "string" && o.name);
  if (!d || !named(d.buildings) || !named(d.people) || !d.buildings.every(b => Array.isArray(b.rooms))) return say(400, { error: "list" });
  const was = await env.MUSIC.get(door.name); if (was) await env.MUSIC.put(door.name + ".before", await was.text(), { httpMetadata: { contentType: "application/json" } });
  await env.MUSIC.put(door.name, JSON.stringify(d), { httpMetadata: { contentType: "application/json" } }); return say(200, {});
}

const HEAD = { "content-type": "application/json", "cache-control": "no-store" };
function say(status, data) { return new Response(JSON.stringify(data), { status, headers: HEAD }); }
async function hash(name, s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(name + ":" + s)))].map(b => b.toString(16).padStart(2, "0")).join(""); }
