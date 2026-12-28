// Builds sitemap.xml from the pages themselves.
// Runs on every deploy (Vercel: vercel.json "buildCommand"; Cloudflare: scripts/cloudflare.mjs), and by hand: node scripts/sitemap.mjs
//
// A page joins the sitemap when its index.html has <link rel="canonical"> and no "noindex".
// Its URL is the canonical. Its lastmod comes from, in order:
//   1. a page's dateModified / datePublished (JSON-LD) or article:modified_time / published_time
//   2. the date of its last git commit, where git history exists (here, in a clone)
//   3. the lastmod the committed sitemap.xml already gives it (on Vercel, whose clone is too shallow for dates)
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { execSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;
const SITE = "https://www.jeremylasne.com";
const SKIP = new Set([".git", "node_modules", "wellness-api", "docs-out", "media", "scripts", "assets"]);

function pages(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...pages(p));
    else if (name === "index.html") out.push(p);
  }
  return out;
}

const attr = (html, re) => (html.match(re) || [])[1];
const meta = (html, key) => attr(html, new RegExp(`<meta[^>]+(?:name|property)="${key}"[^>]+content="([^"]*)"`, "i"));
const day = s => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined);

function jsonld(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      out.push(...(j["@graph"] || [j]));
    } catch { /* a broken block is skipped */ }
  }
  return out;
}

// Vercel and Cloudflare Workers Builds clone only the last commits, so their git dates would all read "today":
// use git only on a full clone off those hosts.
let git = false;
if (!process.env.VERCEL && !process.env.WORKERS_CI) { try { execSync("git rev-parse --git-dir", { cwd: ROOT, stdio: "pipe" }); git = true; } catch {} }
const gitDay = file => {
  if (!git) return undefined;
  try { return day(execSync(`git log -1 --format=%cs -- "${file}"`, { cwd: ROOT, stdio: "pipe" }).toString().trim()); } catch { return undefined; }
};

const before = {};
const mapFile = join(ROOT, "sitemap.xml");
if (existsSync(mapFile)) {
  for (const m of readFileSync(mapFile, "utf8").matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)) before[m[1]] = m[2];
}

const urls = [];
for (const file of pages(ROOT)) {
  const rel = relative(ROOT, file).split(sep).join("/");
  const html = readFileSync(file, "utf8");
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  if (!canonical || /<meta name="robots" content="[^"]*noindex/i.test(html)) continue;
  const ld = jsonld(html);
  const post = ld.find(x => x["@type"] === "BlogPosting" || x["@type"] === "Article");
  const lastmod = day(post?.dateModified) || day(post?.datePublished) || day(meta(html, "article:modified_time")) ||
    day(meta(html, "article:published_time")) || gitDay(rel) || before[canonical];
  urls.push({ loc: canonical, lastmod });
}

// Pages with no index.html: /knowledge is the Knowledge app (knowledge/home.html, routed in vercel.json), built in the jlasne/brain repo.
// Its lastmod is kept from the committed sitemap, or today the first time.
for (const loc of [SITE + "/knowledge/", SITE + "/knowledge/about"]) {
  urls.push({ loc, lastmod: before[loc] || new Date().toISOString().slice(0, 10) });
}

// home first, then the pages by URL
urls.sort((a, b) => (a.loc === SITE + "/" ? -1 : b.loc === SITE + "/" ? 1 : a.loc.localeCompare(b.loc)));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Built by scripts/sitemap.mjs on every deploy: do not edit by hand. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
writeFileSync(mapFile, xml);
console.log(`sitemap.xml: ${urls.length} pages${git ? "" : ", on Vercel: lastmod kept from the committed sitemap"}`);
for (const u of urls) console.log(`  ${u.lastmod || "          "}  ${u.loc}`);
