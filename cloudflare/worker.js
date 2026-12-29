// The Worker runs only on the paths in run_worker_first (wrangler.jsonc). Everything else is a static file.
// 1. Rules from vercel.json (via routes.gen.json): rewrites to other domains (the Knowledge MCP on Convex),
//    and redirects whose target has its own query (the visitor's query is kept, as on Vercel).
// 2. Videos: Cloudflare static files ignore byte ranges, and iPhones then refuse to play them.
//    The Worker answers Range requests with 206 and the bytes asked for.
// 3. The private songs of /timer (music.js), and the private content of /projects and /city (projects.js).
import routes from "./routes.gen.json";
import { isMusic, music } from "./music.js";
import { isPrivate, projects } from "./projects.js";

const PROXIES = routes.proxies.map(p => ({ re: new RegExp(p.src), dest: p.dest }));
const REDIRECTS = routes.redirects.map(r => ({ re: new RegExp(r.src), location: r.location, status: r.status }));
// The MCP methods: POST for calls, GET for its event stream, DELETE to close a session,
// OPTIONS for a browser's CORS check, HEAD as GET.
const METHODS = new Set(["GET", "HEAD", "POST", "DELETE", "OPTIONS"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    for (const rule of REDIRECTS) {
      const m = path.match(rule.re);
      if (m) return redirect(url, rule, m);
    }
    for (const rule of PROXIES) {
      const m = path.match(rule.re);
      if (m) return proxy(request, url, rule, m);
    }
    if (isMusic(path)) return music(request, env);
    if (isPrivate(path)) return projects(request, env);
    if (path.endsWith(".mp4")) return video(request, env);
    return env.ASSETS.fetch(request);
  },
};

// Vercel's order: the visitor's query first, then the target's own.
function redirect(url, rule, m) {
  const to = rule.location.replace(/\$(\d)/g, (_, n) => m[n] ?? "");
  const [path, own] = to.split("?");
  const q = [url.search.slice(1), own].filter(Boolean).join("&");
  return new Response(null, { status: rule.status, headers: { location: path + (q ? "?" + q : "") } });
}

async function proxy(request, url, rule, m) {
  if (!METHODS.has(request.method)) return new Response("Method not allowed", { status: 405, headers: { allow: [...METHODS].join(", ") } });
  // No way out of the target path.
  if (/\.\.|%2e%2e/i.test(url.pathname + url.search) || /%2f|%5c/i.test(url.pathname)) return new Response("Bad request", { status: 400 });

  const target = new URL(rule.dest.replace(/\$(\d)/g, (_, n) => m[n] ?? ""));
  target.search = url.search;

  const headers = new Headers(request.headers);
  for (const h of ["cookie", "host", "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor", "x-forwarded-proto", "x-real-ip"]) headers.delete(h);
  // Ask the target only for the compression the visitor accepts (none if it sent no Accept-Encoding).
  if (!headers.has("accept-encoding")) headers.set("accept-encoding", "identity");
  const res = await fetch(target, {
    method: request.method,
    headers,
    body: ["GET", "HEAD", "DELETE", "OPTIONS"].includes(request.method) ? undefined : request.body,
    redirect: "manual",
  });

  const out = new Headers(res.headers);
  out.delete("set-cookie");
  // A redirect from the target comes back to our own path.
  const loc = out.get("location");
  if (loc) {
    const abs = new URL(loc, target);
    const tail = commonTail(target.pathname, url.pathname);
    const theirBase = target.pathname.slice(0, target.pathname.length - tail);
    const ourBase = url.pathname.slice(0, url.pathname.length - tail);
    if (abs.origin === target.origin && abs.pathname.startsWith(theirBase)) {
      out.set("location", ourBase + abs.pathname.slice(theirBase.length) + abs.search + abs.hash);
    }
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}

// Length of the path end both share (/knowledge/mcp/v0 and /mcp/v0 share "/mcp/v0").
function commonTail(a, b) {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
  return n;
}

async function video(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return env.ASSETS.fetch(request);
  const range = request.headers.get("range");
  const ifRange = request.headers.get("if-range");

  // No range asked (or the file changed since): the static file as is, conditional requests included.
  if (!range) return withRanges(await env.ASSETS.fetch(request));

  // The whole file, without Range or conditional headers.
  const res = await env.ASSETS.fetch(new Request(request.url, { method: "GET" }));
  if (res.status !== 200) return res;
  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  if (ifRange && ifRange !== headers.get("etag")) return new Response(request.method === "HEAD" ? null : res.body, { status: 200, headers });

  // Local dev gives no file size: read the file to know it.
  const body = await res.arrayBuffer();
  const size = body.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let start, end;
  if (m && (m[1] || m[2])) {
    if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  }
  if (start === undefined || start > end || start >= size) {
    headers.set("content-range", `bytes */${size}`);
    headers.delete("content-length");
    return new Response(null, { status: 416, headers });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : body.slice(start, end + 1), { status: 206, headers });
}

function withRanges(res) {
  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
