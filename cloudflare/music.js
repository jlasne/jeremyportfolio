// The private songs of /timer, kept in an R2 bucket (binding MUSIC). Nothing here is public:
// every answer needs the cookie that the code (secret MUSIC_CODE, 8 characters at least) gives.
// The code is short, so each address gets 5 tries a minute (binding TRIES).
//   POST   /timer/music/open        { code }: sets the cookie for a year. DELETE takes it back
//   GET    /timer/music/            the list
//   GET    /timer/music/<id>        a song, with byte ranges (iPhones ask for them)
//   POST   /timer/music/<id>?name=&gain=   starts an upload, PUT ?up=&part= sends a part, POST ?up= ends it
//   DELETE /timer/music/<id>
const BASE = "/timer/music/", YEAR = 31536000, MOST = 50;

export const isMusic = path => path.startsWith(BASE);

export async function music(request, env) {
  if (!env.MUSIC || !env.MUSIC_CODE || env.MUSIC_CODE.length < 8 || !env.TRIES) return say(503, { error: "closed" });
  const url = new URL(request.url), what = url.pathname.slice(BASE.length), method = request.method, pass = await hash(env.MUSIC_CODE);

  if (what === "open") {
    if (method === "DELETE") return say(200, {}, { "set-cookie": cookie("", 0) });
    if (method !== "POST") return say(405, {});
    const { success } = await env.TRIES.limit({ key: request.headers.get("cf-connecting-ip") || "none" });
    if (!success) return say(429, { error: "wait" });
    const body = await request.json().catch(() => ({}));
    if ((await hash(String(body.code || "").trim().toLowerCase())) !== pass) return say(403, { error: "code" });
    return say(200, {}, { "set-cookie": cookie(pass, YEAR) });
  }
  const got = /(?:^|;\s*)music=([0-9a-f]{64})(?:;|$)/.exec(request.headers.get("cookie") || "");
  if (!got || got[1] !== pass) return say(401, { error: "code" });

  if (what === "" && method === "GET") return say(200, await list(env));
  if (!/^\d{10,16}$/.test(what)) return say(404, {});

  if (method === "GET" || method === "HEAD") return song(request, env, what);
  if (method === "DELETE") { await env.MUSIC.delete(what); return say(200, {}); }
  const up = url.searchParams.get("up");
  try {
    if (method === "POST" && !up) {
      if ((await list(env)).length >= MOST) return say(409, { error: "full" });
      const name = encodeURIComponent((url.searchParams.get("name") || "Song").slice(0, 200)), gain = String(+url.searchParams.get("gain") || 1);
      const m = await env.MUSIC.createMultipartUpload(what, { httpMetadata: { contentType: "audio/mpeg" }, customMetadata: { name, gain } });
      return say(200, { up: m.uploadId });
    }
    if (method === "PUT" && up) {
      const part = +url.searchParams.get("part"); if (!(part >= 1 && part <= 1000)) return say(400, {});
      return say(200, await env.MUSIC.resumeMultipartUpload(what, up).uploadPart(part, request.body));
    }
    if (method === "POST") { await env.MUSIC.resumeMultipartUpload(what, up).complete(await request.json()); return say(200, {}); }
  } catch (e) { return say(400, { error: "upload" }); }
  return say(405, {});
}

async function list(env) {
  const { objects } = await env.MUSIC.list({ include: ["customMetadata"] });
  return objects.filter(o => /^\d{10,16}$/.test(o.key)).map(o => ({ id: +o.key, size: o.size, name: decodeURIComponent(o.customMetadata?.name || "Song"), gain: +o.customMetadata?.gain || 1 }));
}

async function song(request, env, id) {
  const head = await env.MUSIC.head(id); if (!head) return say(404, {});
  const size = head.size, h = new Headers({ "content-type": head.httpMetadata?.contentType || "audio/mpeg", "accept-ranges": "bytes", etag: head.httpEtag, "cache-control": "private, max-age=86400" });
  const m = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get("range") || "").trim());
  let start = 0, end = size - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1] === "") start = Math.max(0, size - Number(m[2])); else { start = Number(m[1]); if (m[2] !== "") end = Math.min(Number(m[2]), size - 1); }
    if (start > end) { h.set("content-range", `bytes */${size}`); return new Response(null, { status: 416, headers: h }); }
    h.set("content-range", `bytes ${start}-${end}/${size}`); status = 206;
  }
  h.set("content-length", String(end - start + 1));
  if (request.method === "HEAD") return new Response(null, { status, headers: h });
  const o = await env.MUSIC.get(id, { range: { offset: start, length: end - start + 1 } });
  return o ? new Response(o.body, { status, headers: h }) : say(404, {});
}

function cookie(v, age) { return `music=${v}; Path=${BASE}; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`; }
function say(status, data, more) { return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...more } }); }
async function hash(s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("timer-music:" + s)))].map(b => b.toString(16).padStart(2, "0")).join(""); }
