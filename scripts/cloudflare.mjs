// Cloudflare build: runs on every Workers Build and on `wrangler dev` ("build" in wrangler.jsonc).
// 1. Builds sitemap.xml, as the Vercel buildCommand does.
// 2. Turns vercel.json, the single source, into the files Cloudflare reads:
//    _redirects (redirects and internal rewrites), _headers (header rules),
//    cloudflare/routes.gen.json (rewrites to other domains, and redirects whose target has a query: the Worker serves both).
// Anything it cannot convert stops the build, so a deploy never drops a rule in silence.
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;
const MAX_REDIRECTS = 2000;
const MAX_HEADER_RULES = 100;
const errors = [];
const fail = msg => errors.push(msg);

const vercel = JSON.parse(readFileSync(join(ROOT, "vercel.json"), "utf8"));
const wrangler = JSON.parse(
  readFileSync(join(ROOT, "wrangler.jsonc"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
);

// 1. Sitemap, as on Vercel.
if (vercel.buildCommand !== "node scripts/sitemap.mjs") fail(`buildCommand "${vercel.buildCommand}" is unknown to this script`);
else execFileSync("node", [join(ROOT, "scripts/sitemap.mjs")], { stdio: "inherit" });

// 2. vercel.json keys this script knows. Any other key stops the build.
const KNOWN = new Set(["buildCommand", "outputDirectory", "git", "routes", "headers"]);
for (const k of Object.keys(vercel)) if (!KNOWN.has(k)) fail(`vercel.json key "${k}" has no Cloudflare conversion`);
if (vercel.outputDirectory !== ".") fail(`outputDirectory "${vercel.outputDirectory}": wrangler.jsonc serves "."`);

// Expands a Vercel route regex into _redirects patterns.
// Handles: literals, \. escapes, "x?" and "(...)?", alternations "(a|b)", and a final "(.*)" or "(?:/.*)?" as a splat.
// Returns [{ path, groups }] where groups[i] is the text a capture took, or ":splat".
function expand(src) {
  if (!src.startsWith("^") || !src.endsWith("$")) throw new Error("must start with ^ and end with $");
  let s = src.slice(1, -1);
  let i = 0;
  // Parses a sequence until ")" or "|" or end. Returns a list of { text, groups }.
  function seq() {
    let out = [{ text: "", groups: [] }];
    while (i < s.length && s[i] !== ")" && s[i] !== "|") {
      let alts;
      const c = s[i];
      if (c === "\\") {
        const n = s[i + 1];
        if (!/[./\-?()]/.test(n)) throw new Error(`escape \\${n}`);
        alts = [{ text: n, groups: [] }]; i += 2;
      } else if (c === "(") {
        i++;
        let capture = true;
        if (s.startsWith("?:", i)) { capture = false; i += 2; }
        if (s.startsWith(".*)", i)) {
          i += 3;
          alts = [{ text: "*", groups: capture ? [":splat"] : [] }];
        } else if (s.startsWith("/.*)", i)) {
          i += 4;
          alts = [{ text: "/*", groups: capture ? [":splat"] : [] }];
        } else {
          alts = [];
          for (;;) {
            for (const a of seq()) alts.push(a);
            if (s[i] === "|") { i++; continue; }
            if (s[i] !== ")") throw new Error("unclosed group");
            i++; break;
          }
          if (capture) alts = alts.map(a => ({ text: a.text, groups: [a.text, ...a.groups] }));
        }
      } else if (/[A-Za-z0-9\-_/~]/.test(c)) {
        alts = [{ text: c, groups: [] }]; i++;
      } else {
        throw new Error(`"${c}" at ${i}`);
      }
      if (s[i] === "?") {
        i++;
        alts = [{ text: "", groups: alts[0].groups.map(() => "") }, ...alts];
      }
      const next = [];
      for (const a of out) for (const b of alts) next.push({ text: a.text + b.text, groups: [...a.groups, ...b.groups] });
      out = next;
    }
    return out;
  }
  const res = seq();
  if (i !== s.length) throw new Error(`unexpected "${s[i]}"`);
  for (const r of res) {
    const star = r.text.indexOf("*");
    if (star !== -1 && star !== r.text.length - 1) throw new Error("a wildcard must end the path");
    if (star !== -1 && !r.text.endsWith("/*")) throw new Error("a wildcard must follow a /");
    r.path = r.text || "/";
  }
  return res;
}

// Fills $1, $2 in a destination from one expansion.
const fill = (dest, groups) => dest.replace(/\$(\d)/g, (_, n) => {
  const g = groups[n - 1];
  if (g === undefined) throw new Error(`$${n} has no group`);
  return g;
});

// An asset exists at a URL path (as Cloudflare would find it with auto-trailing-slash).
const assetAt = p => {
  const f = join(ROOT, decodeURIComponent(p));
  const isFile = q => existsSync(q) && statSync(q).isFile();
  return isFile(f) || isFile(f + ".html") || isFile(join(f, "index.html"));
};

// A path the Worker sees first (run_worker_first in wrangler.jsonc). A final * in the path stands for any text.
const workerFirst = path => wrangler.assets.run_worker_first.some(g =>
  new RegExp("^" + g.split("*").map(x => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$").test(path.replace(/\*$/, "x")));

const redirects = [];
const headerRules = [];
const worker = { proxies: [], redirects: [] };
let afterFilesystem = false;

(vercel.routes || []).forEach((r, n) => {
  const where = `routes[${n}] ${r.src || JSON.stringify(r)}`;
  if (r.handle) {
    if (r.handle === "filesystem" && !afterFilesystem) afterFilesystem = true;
    else fail(`${where}: handle "${r.handle}" has no conversion`);
    return;
  }
  const extra = Object.keys(r).filter(k => !["src", "dest", "status", "headers", "continue"].includes(k));
  if (extra.length) return fail(`${where}: keys ${extra.join(", ")} have no conversion`);
  let list;
  try { list = expand(r.src); } catch (e) { return fail(`${where}: ${e.message}`); }

  // Redirect.
  if (r.status && [301, 302, 303, 307, 308].includes(r.status)) {
    const loc = r.headers?.Location;
    if (!loc || Object.keys(r.headers).length !== 1 || r.dest) return fail(`${where}: a redirect needs only a Location`);
    if (afterFilesystem) return fail(`${where}: a redirect after the filesystem has no conversion`);
    // _redirects drops the visitor's query when the target has its own: the Worker merges both, as Vercel does.
    if (loc.includes("?")) {
      for (const e of list) if (!workerFirst(e.path)) fail(`${where}: ${e.path} is missing from run_worker_first in wrangler.jsonc`);
      worker.redirects.push({ src: r.src, location: loc, status: r.status });
      return;
    }
    for (const e of list) {
      try { redirects.push([e.path, fill(loc, e.groups), r.status]); } catch (err) { fail(`${where}: ${err.message}`); }
    }
    return;
  }
  if (r.status) return fail(`${where}: status ${r.status} has no conversion`);

  // Rewrite to another domain: served by the Worker.
  if (r.dest && /^https?:\/\//.test(r.dest)) {
    if (r.headers || afterFilesystem) return fail(`${where}: a proxy with headers or after the filesystem has no conversion`);
    for (const e of list) if (!workerFirst(e.path)) fail(`${where}: ${e.path} is missing from run_worker_first in wrangler.jsonc`);
    worker.proxies.push({ src: r.src, dest: r.dest });
    return;
  }

  // Internal rewrite: a 200 rule.
  if (r.dest) {
    if (r.headers) return fail(`${where}: a rewrite with headers has no conversion`);
    for (const e of list) {
      if (e.path.includes("*")) return fail(`${where}: a rewrite with a wildcard has no conversion`);
      // After the filesystem, Vercel rewrites only when no file matches. The 200 rule runs first on
      // Cloudflare, so it is the same only while no file sits at that path.
      if (afterFilesystem && assetAt(e.path)) return fail(`${where}: a file exists at ${e.path}`);
      let to;
      try { to = fill(r.dest, e.groups); } catch (err) { return fail(`${where}: ${err.message}`); }
      // auto-trailing-slash serves x.html at /x and x/index.html at /x/: point the rule at that URL.
      to = to.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
      if (!assetAt(to)) return fail(`${where}: ${to} is no file`);
      if (to === e.path) continue; // Cloudflare already serves it there.
      redirects.push([e.path, to, 200]);
    }
    return;
  }

  // Header rule.
  if (r.headers && r.continue) {
    for (const e of list) headerRules.push([e.path, r.headers]);
    return;
  }
  fail(`${where}: no conversion`);
});

for (const h of vercel.headers || []) {
  if (Object.keys(h).some(k => !["source", "headers"].includes(k))) { fail(`headers ${h.source}: only source and headers convert`); continue; }
  const src = h.source.replace(/\/:path\*$/, "/*").replace(/\(\.\*\)$/, "*");
  if (/[:()]/.test(src)) { fail(`headers ${h.source}: pattern has no conversion`); continue; }
  headerRules.push([src, Object.fromEntries(h.headers.map(x => [x.key, x.value]))]);
}

// Drop a header rule a shorter one already covers with the same headers (else the header is sent twice).
const covers = (a, b) => a !== b && a.endsWith("*") && b.startsWith(a.slice(0, -1));
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const headersKept = headerRules.filter(([p, h]) => !headerRules.some(([q, g]) => covers(q, p) && same(g, h)));

if (redirects.length > MAX_REDIRECTS) fail(`${redirects.length} redirects, the limit is ${MAX_REDIRECTS}`);
if (headersKept.length > MAX_HEADER_RULES) fail(`${headersKept.length} header rules, the limit is ${MAX_HEADER_RULES}`);

if (errors.length) {
  console.error("Cloudflare build stopped. vercel.json has rules this script cannot convert:\n- " + errors.join("\n- "));
  process.exit(1);
}

const stamp = "# Built from vercel.json by scripts/cloudflare.mjs. Do not edit: edit vercel.json.\n";
writeFileSync(join(ROOT, "_redirects"), stamp + redirects.map(r => r.join(" ")).join("\n") + "\n");
writeFileSync(join(ROOT, "_headers"), stamp + headersKept.map(([p, h]) =>
  p + "\n" + Object.entries(h).map(([k, v]) => `  ${k}: ${v}`).join("\n")).join("\n") + "\n");
writeFileSync(join(ROOT, "cloudflare/routes.gen.json"), JSON.stringify(worker, null, 2) + "\n");
console.log(`Cloudflare: ${redirects.filter(r => r[2] !== 200).length} redirects, ${redirects.filter(r => r[2] === 200).length} rewrites, ${worker.redirects.length} Worker redirects, ${worker.proxies.length} proxies, ${headersKept.length} header rules.`);
