/* Every page has to keep its layout when a browser translates it. This opens each page at 6 sizes, replaces the
   texts the way Chrome does (two <font> around each, about 35% longer, short words 60%), and lists what is new:
   a page wider than the screen, a text cut, off the screen, out of its box, or over another one.
     node scripts/translate-check.cjs            all pages
     node scripts/translate-check.cjs /games/    one page
   Needs Playwright. Answers "ok" per page, and exits with 1 if something breaks. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const PAGES = process.argv.length > 2 ? process.argv.slice(2) : ["/", "/about/", "/timer/", "/games/", "/games/#sudoku", "/games/#naval-battle", "/games/#thin-ice", "/games/#sprouts", "/games/#the-bridge", "/workout/", "/workout/v2/", "/projects/", "/wellness/", "/wellness/details/", "/knowledge/home.html", "/knowledge/about.html"];
const SIZES = [[320, 640], [390, 844], [768, 1024], [1100, 800], [1440, 900], [844, 390]], TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".json": "application/json" };
function inPage() {
/* acts like Chrome's page translation: every text goes in two <font>, longer, and new texts follow */
window.__tr=(rate)=>{const W=" lorem de la plus avec notre pour une dans votre semaine nouvelle ensemble";
const grow=s=>{const k=s.trim();if(!/[A-Za-z]{2}/.test(k))return s;const r=(k.length<12?1.6:k.length<30?1.45:1.33)*rate,n=Math.round(k.length*r);const ws=k.split(/\s+/);let out;if(ws.length===1){out=k+"ationseren".repeat(3).slice(0,n-k.length)}else{out=k;let i=0;const E=W.trim().split(" ");while(out.length<n)out+=" "+E[i++%E.length]}return s.replace(k,()=>out)};
const skip=e=>e.closest('[translate="no"],.notranslate,script,style,noscript,textarea,code,font');
const one=n=>{if(!n.parentElement||skip(n.parentElement)||n.parentElement.namespaceURI!=="http://www.w3.org/1999/xhtml")return;const g=grow(n.data);if(g===n.data)return;const a=document.createElement("font"),b=document.createElement("font");a.style.verticalAlign=b.style.verticalAlign="inherit";b.textContent=g;a.append(b);n.replaceWith(a)};
const all=r=>{if(r.nodeType===3)return one(r);const w=document.createTreeWalker(r,4),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(one)};
document.documentElement.classList.add("translated-ltr");document.documentElement.lang="fr";all(document.body);
new MutationObserver(ms=>ms.forEach(m=>{if(m.type==="characterData")one(m.target);m.addedNodes.forEach(n=>n.isConnected&&all(n))})).observe(document.body,{childList:true,subtree:true,characterData:true})};
/* what is wrong on screen */
window.__bad=()=>{const out=[],W=document.documentElement.clientWidth,vis=e=>{for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);const q=p.getBoundingClientRect();if(s.position==="absolute"&&s.overflowX==="hidden"&&q.width<3)return false;if(s.display==="none"||s.visibility==="hidden"||+s.opacity===0)return false}return true};
const pg=document.documentElement.scrollWidth-W;if(pg>1)out.push("PAGE WIDER +"+pg);
const w=document.createTreeWalker(document.body,4),R=[];while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!n.data.trim()||!e||e.closest("script,style,noscript,.sr,.sr-only,.visually-hidden,svg")||!vis(e)||e.closest("details:not([open]) > :not(summary)"))continue;const r=document.createRange();r.selectNodeContents(n);const rs=[...r.getClientRects()].filter(b=>b.width>1&&b.height>1);if(!rs.length)continue;const x0=Math.min(...rs.map(b=>b.left)),x1=Math.max(...rs.map(b=>b.right)),y0=Math.min(...rs.map(b=>b.top)),y1=Math.max(...rs.map(b=>b.bottom));let t=n.data.trim().slice(0,28),own=e;while(own.tagName==="FONT")own=own.parentElement;const id=own.tagName.toLowerCase()+"."+(own.getAttribute("class")||"").split(" ")[0];
let sc=null,cut=0,cl=null;for(let p=own;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll/.test(s.overflowX+s.overflowY)){sc=p;break}if(/hidden|clip/.test(s.overflowX)&&(x1>b.right+2||x0<b.left-2)){cut=Math.round(Math.max(x1-b.right,b.left-x0));cl=s.textOverflow==="ellipsis"?"ellipsis":"CUT";break}if(/hidden|clip/.test(s.overflowY)&&y1>b.bottom+4&&b.height>0){cut=Math.round(y1-b.bottom);cl="CUT below";break}}
if(cut)out.push(cl+" "+cut+" "+id+" '"+t+"'");else if(!sc&&(x1>W+1||x0<-1))out.push("OFF SCREEN "+id+" '"+t+"'");
/* a filled box its words leave */
if(!sc)for(let p=own,k=0;p&&p!==document.body&&k<4;p=p.parentElement,k++){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(s.display==="inline")continue;if((s.backgroundColor!=="rgba(0, 0, 0, 0)"||parseFloat(s.borderTopWidth)>0&&s.borderTopStyle!=="none"&&parseFloat(s.borderLeftWidth)>0)){if(x1>b.right+2||x0<b.left-2||y1>b.bottom+4||y0<b.top-4)out.push("OUT OF BOX "+id+" '"+t+"' "+Math.round(Math.max(x1-b.right,b.left-x0,y1-b.bottom,b.top-y0)));break}}
if(!sc)R.push({own,t,id,rs})}
for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(a.own===b.own||a.own.contains(b.own)||b.own.contains(a.own))continue;let hit=0;for(const p of a.rs)for(const q of b.rs){const pt=p.top+p.height*.2,pb=p.bottom-p.height*.2,qt=q.top+q.height*.2,qb=q.bottom-q.height*.2,ox=Math.min(p.right,q.right)-Math.max(p.left,q.left),oy=Math.min(pb,qb)-Math.max(pt,qt);if(ox>3&&oy>Math.min(p.height,q.height)*.25)hit=1}if(hit)out.push("OVERLAP "+a.id+" '"+a.t+"' x "+b.id+" '"+b.t+"'")}
return [...new Set(out)]};
}
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
server.listen(0, "127.0.0.1", async () => {
  const base = "http://127.0.0.1:" + server.address().port, b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), jobs = PAGES.flatMap(u => SIZES.map(z => [u, z])), found = {}; let bad = 0;
  const run = async () => { let j; while (j = jobs.shift()) { const [u, [width, height]] = j, c = await b.newContext({ viewport: { width, height } }), p = await c.newPage(), out = []; p.on("pageerror", e => out.push("ERROR " + e.message));
    try { await p.goto(base + u); await p.waitForTimeout(1200); await p.evaluate(inPage); await p.evaluate(() => document.querySelectorAll("details").forEach(d => { if (!d.closest(".top")) d.open = true; })); const was = await p.evaluate(() => __bad()); await p.evaluate(() => __tr(1)); await p.waitForTimeout(900); out.push(...(await p.evaluate(() => __bad())).filter(t => !was.includes(t))); } catch (e) { out.push("STOP " + String(e).slice(0, 160)); }
    await c.close(); if (out.length) { bad++; (found[u] = found[u] || []).push(width + " px: " + out.slice(0, 5).join(" | ")); } } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(run)); PAGES.forEach(u => console.log(u, found[u] ? "\n  " + found[u].join("\n  ") : "ok")); await b.close(); server.close(); process.exit(bad ? 1 : 0);
});
