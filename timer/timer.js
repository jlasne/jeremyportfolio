/* /timer. A clock, a session cut in rounds by plan.js, music and a bell. What is left is never shown.
   Sleep mode: a breath to follow, music that fades, a black screen with no hour, and a soft bell in the morning.
   The music stays in this browser, unless its owner opens the private storage with a code. */
(function () {
  var doc = document, root = doc.documentElement, body = doc.body, q = function (s) { return doc.querySelector(s); }, MIN = 6e4;
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem("timer." + k)); return v === null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem("timer." + k, JSON.stringify(v)); } catch (e) {} }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function hour(t) { var d = new Date(t); return two(d.getHours()) + ":" + two(d.getMinutes()); }

  q(".theme").addEventListener("click", function () { var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} });

  /* ---- the clock: a digit that changes rolls up, the next one follows a moment later ---- */
  var clock = q(".clock"), cells = clock.querySelectorAll("b"), shown = "", calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function face() {
    var s = hour(Date.now()).replace(":", ""), n = 0; if (s === shown) return; clock.setAttribute("datetime", hour(Date.now())); clock.setAttribute("aria-label", hour(Date.now()));
    for (var i = 3; i >= 0; i--) if (s[i] !== shown[i]) roll(cells[i], s[i], n++ * 110);
    shown = s; offer();
  }
  function roll(cell, d, wait) {
    var old = [].slice.call(cell.children), now = doc.createElement("span"); now.textContent = d; cell.append(now);
    if (calm || !now.animate || doc.hidden) return old.forEach(function (o) { o.remove(); });
    var how = { duration: 900, delay: wait, easing: "cubic-bezier(.3, 1.35, .5, 1)", fill: "both" };
    now.animate([{ transform: "translateY(100%)" }, { transform: "none" }], how); old.forEach(function (o) { o.animate([{ transform: "none" }, { transform: "translateY(-100%)" }], how).onfinish = function () { o.remove(); }; });
  }

  /* ---- the setup: one hour, the one to stop at. It opens on the quarter that is about 2 hours away ---- */
  var LOW = 25, HIGH = 600, WANT = 40, end = q(".end"), mine = false;
  function offer() { if (mode === "sleep") return tip(); if (!S && !mine && doc.activeElement !== end) end.value = hour(Math.ceil((Date.now() + 112 * MIN) / (15 * MIN)) * 15 * MIN); }
  function note(t) { q(".note").textContent = t; }
  end.addEventListener("input", function () { mine = true; note(""); if (mode === "sleep") { put("wake", end.value); tip(); } });
  q(".setup").addEventListener("submit", function (e) {
    e.preventDefault(); var p = end.value.split(":"), d = new Date(); d.setHours(+p[0], +p[1], 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1);
    var m = (d - Date.now()) / MIN; if (mode === "sleep") return m < 20 ? note("At least 20 minutes from now") : lie(+d); if (m < LOW) return note("At least 25 minutes from now"); if (m > HIGH) return note("At most 10 hours from now"); note(""); start(+d);
  });

  /* ---- the session. S: { end, list: [{ k, at }], i, from }, "at" is the moment a part ends ---- */
  var S = get("run", null), over = false;
  if (S && (!S.list || S.end < Date.now())) S = null;
  function lay(from, parts) { var t = from; return parts.map(function (p) { t += p.d * MIN; return { k: p.k, at: t }; }); }
  function kind() { return N ? N.k : S ? S.list[S.i].k : over ? "done" : "idle"; }
  function save() { put("run", S); }
  function start(to) { var now = Date.now(); over = false; S = { end: to, i: 0, from: now, list: lay(now, rhythm.plan((to - now) / MIN, WANT)) }; save(); sound(); play(true); paint(); }
  function stop(done) { S = null; mine = false; over = !!done; save(); hush(); play(false); paint(); offer(); }
  /* the hours decide, never a click: a part starts when the one before it ends */
  function turn() { S.i++; if (S.i >= S.list.length) return finish(); save(); }
  function finish() { stop(true); bell("done"); }
  function enter() { var k = kind(); play(false); paint(); bell(k); }
  function check() {
    face(); loop(); if (N) return dark(); if (!S) return; var n = 0;
    while (S && Date.now() >= S.list[S.i].at && n++ < 99) turn();
    if (S && n) enter();
  }
  q(".stop").addEventListener("click", function () { if (S) stop(false); });
  /* the rounds up to the end: what is done, where you are, what is left. No length */
  var ahead = q(".ahead");
  function road() {
    var u = q(".road"); u.textContent = ""; q(".until").textContent = hour(S.end); q(".which").textContent = (kind() === "focus" ? "Focus " : "Rest ") + ((S.i >> 1) + 1) + " of " + (S.list.length + (kind() === "focus" ? 1 : -1)) / 2;
    S.list.forEach(function (p, i) { var li = doc.createElement("li"); li.className = p.k + (i < S.i ? " did" : i === S.i ? " on" : ""); li.setAttribute("aria-label", (p.k === "focus" ? "Focus" : "Rest") + (i < S.i ? ", done" : i === S.i ? ", now" : "")); u.append(li); });
  }
  q(".when").addEventListener("click", function () { if (S) { road(); ahead.showModal(); } });
  ahead.addEventListener("click", function () { ahead.close(); });
  function paint() {
    var k = kind(); body.setAttribute("data-s", k); doc.title = (N ? "Good night" : S ? k[0].toUpperCase() + k.slice(1) : mode === "sleep" ? "Sleep" : "Timer") + " · Jeremy Lasne"; awake(); if (!S) return ahead.close(); if (ahead.open) road();
    var d = new Date(S.end); q(".at").textContent = hour(S.end) + ", " + d.toLocaleDateString("en-GB", { weekday: "short" }) + " " + d.getDate() + " " + d.toLocaleDateString("en-GB", { month: "short" }); doc.querySelectorAll(".part").forEach(function (b) { b.setAttribute("aria-current", b.dataset.k === k); });
  }

  /* ---- sleep mode. N: { k, wake, from, calm, quiet, edge, seen }
     breathe: a breath to follow, until "calm". fall: the music, until "quiet". night: nothing.
     awake: somebody touched the screen. morning: the bell. The hour is never shown before the morning ---- */
  var N = get("night", null), mode = "work", DAWN = 10 * MIN;
  if (N && (!N.wake || N.wake < Date.now())) N = null;
  /* a length drawn on a bell curve, never outside a..b */
  function draw(m, s, a, b) { return Math.min(b, Math.max(a, m + s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()))) * MIN; }
  function tone(d) { root.setAttribute("data-theme", d ? "dark" : "light"); }
  function set(m) {
    mode = m; mine = false; body.setAttribute("data-m", m); q(".mode").setAttribute("aria-checked", m === "sleep");
    q(".what").textContent = m === "sleep" ? "I wake up at" : "I stop at"; q(".go").textContent = m === "sleep" ? "Good night" : "OK, go"; note("");
    if (m === "sleep") { voice(); tone(true); end.value = get("wake", "07:00"); tip(); }
    else { var t = null, h = new Date().getHours(); try { t = localStorage.getItem("theme"); } catch (e) {} tone(t === "dark" || (t !== "light" && (h >= 19 || h < 7))); offer(); }
  }
  q(".mode").addEventListener("click", function () { over = false; set(mode === "sleep" ? "work" : "sleep"); paint(); });
  /* the bedtime that leaves 8 hours, as long as it is ahead */
  function tip() { if (N || !end.value) return; var p = end.value.split(":"), d = new Date(); d.setHours(+p[0], +p[1], 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); var bed = d - 480 * MIN; note(bed > Date.now() ? "8 hours if you sleep by " + hour(bed) : ""); }
  function lie(to) {
    var now = Date.now(), all = to - now; over = false; note("");
    N = { k: "breathe", wake: to, calm: now + Math.round(Math.min(draw(4, .6, 3, 5), all / 6) / 1e4) * 1e4 /* whole breaths: it ends on a breath out */, edge: Math.min(draw(50, 8, 30, 70), all / 4) }; N.quiet = Math.min(N.calm + draw(27.5, 6, 15, 40), to - DAWN);
    q(".music").hidden = true; q(".menu").setAttribute("aria-expanded", false); sound(); play(true); turnAt = 0; from = now; if (doc.activeElement) doc.activeElement.blur();
    if (root.requestFullscreen) try { root.requestFullscreen({ navigationUI: "hide" }).catch(function () {}); } catch (e) {}
    go("breathe");
  }
  function go(k) { N.k = k; N.seen = Date.now(); put("night", N); if (k === "breathe") q(".second").textContent = "Skip"; paint(); dark(); }
  /* the voice of the breath, to follow with closed eyes: "breathe in", 5 s later "breathe out". Each word is set on the clock of the sound a moment ahead, so it falls with the buddies */
  var WORDS = ["in", "out"], words = [], vv = get("voice", 70), said = null, from = 0, turnAt = 0, BREATH = 5000;
  function voice() { WORDS.forEach(function (w, i) { if (!words[i]) { words[i] = {}; fetch("/timer/breathe-" + w + ".mp3").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { words[i].raw = b; ready(); }).catch(function () { words[i] = null; }); } }); }
  function ready() { if (ac) words.forEach(function (w) { if (w && w.raw) { var b = w.raw; w.raw = null; ac.decodeAudioData(b, function (a) { w.play = a; if (N) talk(); }, function () {}); } }); }
  function word(i, t) { var w = words[i]; if (!w || !w.play || !vv) return; var g = ac.createGain(); g.gain.value = Math.pow(vv / 100, 1.6) * 1.6; said = ac.createBufferSource(); said.buffer = w.play; said.connect(g); g.connect(ac.destination); said.start(t); }
  function talk() {
    if (!N || N.k !== "breathe" || !from || !ac || ac.state !== "running") return; var now = Date.now(), at = from + turnAt * BREATH;
    if (now - at > 1500) { turnAt = Math.ceil((now - from) / BREATH); at = from + turnAt * BREATH; }
    if (at - now > 1200 || at > N.calm - 1000 || !words[turnAt % 2] || !words[turnAt % 2].play) return; word(turnAt % 2, ac.currentTime + Math.max(0, at - now) / 1e3); turnAt++;
  }
  function quietly() { if (said) try { said.stop(); } catch (e) {} said = null; }
  q(".vv").value = vv; q(".vv").addEventListener("input", function () { vv = +this.value; put("voice", vv); }); q(".vv").addEventListener("change", function () { sound(); quietly(); if (ac) word(0, ac.currentTime + .08); });
  /* twice a second: what has to end ends, and the last ten minutes bring the light */
  function dark() {
    var now = Date.now(), left = N.quiet - now, x = Math.max(0, Math.min(1, 1 - (N.wake - now) / DAWN));
    root.style.setProperty("--bg", "rgb(" + [243, 205, 140].map(function (c) { return Math.round(c * x * x); }) + ")");
    if (now >= N.wake) { if (!rings) { N.k = "morning"; paint(); bell("wake"); } return; }
    if (N.quiet) { if (left <= 0) { N.quiet = 0; wish = false; clearInterval(fade); song.pause(); if (N.k === "fall") return go("night"); put("night", N); } else if (left < MIN) { clearInterval(fade); song.volume = level() * left / MIN; } }
    talk(); if (N.k === "breathe" && now >= N.calm) go("fall"); else if (N.k === "awake" && now > N.seen + 3e4) go(N.quiet ? "fall" : "night");
  }
  /* a touch at night. Far from the hour set: back to sleep, with new music. Close to it: you can get up. "edge" is drawn once a night */
  function near() { return N.wake - Date.now() < N.edge; }
  function wakes() { var up = near(); q(".can").hidden = !up; q(".first").textContent = up ? "I\u2019m up" : "Go back to sleep"; q(".second").textContent = up ? "Go back to sleep" : "End the night"; go("awake"); }
  function back() { var now = Date.now(); N.quiet = Math.min(now + draw(27.5, 6, 15, 40), N.wake - DAWN); if (N.quiet - now > MIN) play(true); else N.quiet = 0; go(N.quiet ? "fall" : "night"); }
  function rise() { var day = N.k === "morning" || near(); N = null; put("night", null); hush(); play(false); root.style.removeProperty("--bg"); if (doc.fullscreenElement) doc.exitFullscreen().catch(function () {}); over = day; set(day ? "work" : "sleep"); paint(); }
  doc.addEventListener("click", function (e) { if (!N || rings || e.target.closest("button")) return; if (N.k === "fall" || N.k === "night") wakes(); });
  addEventListener("keydown", function (e) { if (N && !rings && (N.k === "fall" || N.k === "night") && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); wakes(); q(".first").focus(); } });
  q(".first").addEventListener("click", function () { if (!N) return; if (near()) rise(); else back(); });
  q(".second").addEventListener("click", function () { if (!N) return; if (N.k === "breathe") { quietly(); go("fall"); } else if (near()) back(); else rise(); });

  /* ---- the bell: a few soft notes ---- */
  var ac = null, out, late = [], vb = get("bell", 70), hum;
  function sound() {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ac) {
      ac = new A(); out = ac.createGain(); out.connect(ac.destination);
      /* far too soft to hear: it keeps the page awake in a tab at the back */
      hum = ac.createOscillator(); var g = ac.createGain(); hum.frequency.value = 60; g.gain.value = .0004; hum.connect(g); g.connect(ac.destination); hum.start();
    }
    ready(); if (ac.state !== "running") ac.resume();
  }
  /* a soft note: it swells in 40 ms, then fades on its own. No sharp strike, almost no high sound */
  function bar(f, t, v) { [[1, 1, 2.6], [2, .16, 1.4], [3, .04, .8]].forEach(function (p) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * p[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * p[1], t + .04); g.gain.setTargetAtTime(0, t + .04, p[2] / 5); o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + .3); late.push(o); }); }
  /* the alarm: a phrase that comes back every 3.2 s until "Snooze". It starts soft and is at full volume on the 4th */
  var TUNE = { rest: [784, 659, 523], focus: [523, 659, 784], done: [523, 659, 784, 1047], wake: [392, 494, 587, 784] }, SAY = { rest: "Time to rest", focus: "Back to work", done: "Done. Well worked", wake: "Good morning" }, box = q(".alarm"), rings = null;
  function phrase(k, t, v) { TUNE[k].forEach(function (f, i) { bar(f, t + i * .36, v); }); }
  function loud() { var v = N ? Math.max(vb, 45) : vb; out.gain.cancelScheduledValues(0); out.gain.setValueAtTime(Math.pow(v / 100, 1.6), ac.currentTime); }
  function bell(k) {
    sound(); hush(); rings = { k: k, n: 0, at: 0 }; q(".alarm-say").textContent = SAY[k]; box.setAttribute("data-k", k); q(".snooze").textContent = k === "wake" ? "I\u2019m up" : "Snooze"; if (!box.open) box.showModal(); q(".snooze").focus(); doc.title = SAY[k] + " \u00b7 Timer"; loop();
  }
  function loop() {
    if (!rings || !ac) return; if (ac.state !== "running") ac.resume(); if (ac.currentTime < rings.at - .9) return;
    if (!rings.n) loud(); var t = Math.max(rings.at, ac.currentTime + .08); phrase(rings.k, t, rings.k === "wake" ? Math.min(.6, .04 + rings.n++ * .035) : Math.min(.6, .24 + rings.n++ * .12)); /* in the morning, 50 s to reach full volume */ rings.at = t + 3.2; late = late.slice(-36);
    if (navigator.vibrate && (rings.k !== "wake" || rings.n > 6)) try { navigator.vibrate([200, 200, 200]); } catch (e) {}
  }
  function hush() { rings = null; late.forEach(function (o) { try { o.stop(); } catch (e) {} }); late = []; if (box.open) box.close(); }
  /* one tap, or Space, Enter, Escape: silence, and the music comes in if it is time to work */
  function snooze() { if (!rings) return; if (N) return rise(); hush(); paint(); if (S) play(kind() === "focus"); }
  q(".snooze").addEventListener("click", snooze); box.addEventListener("cancel", function (e) { e.preventDefault(); snooze(); });
  addEventListener("pointerdown", function () { if (S || N || rings) sound(); if (S && !rings && kind() === "focus" && song.paused && blocked) play(true); }, true);
  q(".vb").value = vb; q(".vb").addEventListener("input", function () { vb = +this.value; put("bell", vb); }); q(".vb").addEventListener("change", function () { sound(); if (ac && !rings) { loud(); phrase("focus", ac.currentTime + .08, .6); } }); q(".ring").addEventListener("click", function () { bell(S ? kind() : "focus"); });

  /* ---- the music: files kept in this browser ---- */
  var song = q("audio"), tracks = [], cur = get("track", 0), vm = get("vol", 50), url = "", loaded = 0, blocked = false, fade = 0, db = null, wish = false;
  function level() { var t = tracks.filter(function (t) { return t.id === cur; })[0]; return Math.min(1, Math.pow(vm / 100, 1.6) * (t && t.gain || 1)); }
  function open() { return new Promise(function (ok, no) { var r = indexedDB.open("timer", 1); r.onupgradeneeded = function () { r.result.createObjectStore("tracks", { keyPath: "id" }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); }
  function store(mode, f) { return new Promise(function (ok, no) { if (!db) return no(); var t = db.transaction("tracks", mode), r = f(t.objectStore("tracks")); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = no; }); }
  function load() {
    var t = tracks.filter(function (t) { return t.id === cur; })[0] || tracks[0]; if (!t) { loaded = 0; song.removeAttribute("src"); return false; } cur = t.id; if (loaded === cur) return true;
    if (url) URL.revokeObjectURL(url); url = t.file ? URL.createObjectURL(t.file) : ""; song.src = url || HOME + t.id; loaded = cur; var at = get("at." + cur, 0); if (at) song.addEventListener("loadedmetadata", function () { if (at < song.duration - 5) song.currentTime = at; }, { once: true }); return true;
  }
  function ramp(to, then) { clearInterval(fade); var from = song.volume, n = 0; fade = setInterval(function () { n++; song.volume = Math.max(0, Math.min(1, from + (to - from) * n / 25)); if (n >= 25) { clearInterval(fade); if (then) then(); } }, 60); }
  function play(on) {
    wish = on; blocked = false; if (on) { if (!load()) return; if (song.paused) song.volume = 0; var p = song.play(); if (p) p.then(function () { ramp(level()); }, function () { blocked = true; }); }
    else if (!song.paused) ramp(0, function () { song.pause(); });
  }
  function list() {
    var u = q(".tracks"), on = tracks.filter(function (t) { return t.id === cur; })[0]; q(".name").textContent = on ? on.name : "Music"; q(".name").translate = !on; /* a title is a name: never translated */ u.translate = false; u.textContent = ""; tracks.forEach(function (t) {
      var li = doc.createElement("li"), a = doc.createElement("button"), x = doc.createElement("button"); li.className = t.id === cur ? "on" : ""; a.type = x.type = "button"; a.className = "pick"; a.textContent = a.title = t.name; if (t.id === cur) a.setAttribute("aria-current", "true"); x.className = "out"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Remove " + t.name);
      a.addEventListener("click", function () { if (cur === t.id && !song.paused && wish) return play(false); if (cur !== t.id) keep(); cur = t.id; put("track", cur); list(); if (!S || (kind() === "focus" && !rings)) play(true); /* a break stays silent: the song is ready for the next round */ });
      x.addEventListener("click", function () { if (!confirm("Remove " + t.name + (t.far ? " from every device?" : " from this browser?"))) return; if (t.far) ask("DELETE", t.far); if (loaded === t.id) { song.pause(); loaded = 0; wish = false; } tracks = tracks.filter(function (o) { return o !== t; }); store("readwrite", function (s) { return s.delete(t.id); }).catch(function () {}); if (cur === t.id) cur = tracks[0] ? tracks[0].id : 0; list(); });
      li.append(a, x); u.append(li);
    });
  }
  function keep() { if (loaded && song.currentTime) put("at." + loaded, Math.floor(song.currentTime)); }
  /* one song is louder than another: listen to a slice of the middle and set them all to the same level */
  function weigh(f) {
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, m = Math.floor(f.size / 2);
    return f.slice(m, m + 8e5).arrayBuffer().then(function (b) { return new O(1, 1, 44100).decodeAudioData(b); }).then(function (a) { var d = a.getChannelData(0), s = 0; for (var i = 0; i < d.length; i += 7) s += d[i] * d[i]; return Math.max(.2, Math.min(3, .1 / Math.sqrt(s / (d.length / 7)))); }).catch(function () { return 1; });
  }
  q(".add input").addEventListener("change", function () {
    var files = [].slice.call(this.files), box = this, first = !tracks.length; if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    files.reduce(function (p, f, n) {
      return p.then(function () { return weigh(f); }).then(function (g) {
        var t = { id: Date.now() + n, size: f.size, name: f.name.replace(/\.[a-z0-9]+$/i, "").replace(/\s+/g, " ").trim(), file: f, gain: g }; tracks.push(t); if (!cur || tracks.length === 1) { cur = t.id; put("track", cur); } list();
        return store("readwrite", function (s) { return s.put(t); }).catch(function () { note("Not enough room to keep " + t.name + ": it plays until you close the page"); });
      });
    }, Promise.resolve()).then(function () { box.value = ""; if (first && S && !rings && kind() === "focus") play(true); body.setAttribute("data-tracks", tracks.length); if (mineOn) share(); });
  });
  q(".vm").value = vm; q(".vm").addEventListener("input", function () { vm = +this.value; put("vol", vm); clearInterval(fade); song.volume = level(); });
  q(".menu").addEventListener("click", function () { var o = this.getAttribute("aria-expanded") !== "true"; this.setAttribute("aria-expanded", o); q(".music").hidden = !o; });
  /* ---- the private storage: the same songs on every device, behind a code ---- */
  var HOME = "/timer/music/", mineOn = get("mine", false), busy = false, PART = 2e7;
  function ask(how, path, data) { return fetch(HOME + path, { method: how, body: data === undefined ? undefined : data instanceof Blob ? data : JSON.stringify(data) }).then(function (r) { if (r.status === 401) { mineOn = false; put("mine", false); door(); } if (!r.ok) throw r.status; return r.json(); }); }
  function tell(t) { q(".sync").textContent = t; }
  function door() { q(".mine").textContent = mineOn ? "Close my music on this device" : "My music on every device"; q(".code").hidden = true; }
  q(".mine").addEventListener("click", function () {
    tell(""); if (!mineOn) { q(".code").hidden = !q(".code").hidden; if (!q(".code").hidden) q(".code input").focus(); return; }
    ask("DELETE", "open").catch(function () {}); mineOn = false; put("mine", false); tracks.forEach(function (t) { delete t.far; }); if (!tracks.some(function (t) { return t.file && t.id === loaded; })) { song.pause(); loaded = 0; wish = false; } tracks = tracks.filter(function (t) { return t.file; }); if (!tracks.some(function (t) { return t.id === cur; })) cur = tracks[0] ? tracks[0].id : 0; door(); list();
  });
  q(".code").addEventListener("submit", function (e) {
    e.preventDefault(); unlock(this.querySelector("input").value);
  });
  function unlock(code) {
    tell("Opening"); return ask("POST", "open", { code: code }).then(function () { q(".code input").value = ""; mineOn = true; put("mine", true); door(); tell(""); return far(); }, function (s) { tell(s === 403 ? "Wrong code" : s === 429 ? "Too many tries. Try again in an hour" : "The storage is closed for now"); });
  }
  /* the personal link, /timer/#music=code: it opens the storage, then the code leaves the address bar */
  var key = /^#music=(.+)$/.exec(location.hash); if (key) history.replaceState(null, "", location.pathname);
  /* the list of the storage joins the one of this browser: a song in both shows once, and plays from here */
  function far() {
    return ask("GET", "").then(function (a) {
      a.forEach(function (o) { var t = tracks.filter(function (t) { return t.id === o.id || (t.name === o.name && (t.size || t.file && t.file.size) === o.size); })[0]; if (t) t.far = String(o.id); else tracks.push({ id: o.id, name: o.name, gain: o.gain, size: o.size, far: String(o.id) }); });
      if (!cur && tracks[0]) { cur = tracks[0].id; put("track", cur); } if (!loaded) load(); list(); body.setAttribute("data-tracks", tracks.length); if (S && !rings && kind() === "focus" && song.paused) play(true); return share();
    }).catch(function () { if (mineOn) tell("No connection to your music"); });
  }
  /* what only this browser has goes up, 20 MB at a time */
  function share() {
    var t = tracks.filter(function (t) { return t.file && !t.far; })[0]; if (busy || !mineOn) return; if (!t) return; busy = true;
    var f = t.file, n = Math.ceil(f.size / PART), id = String(t.id), done = [];
    return ask("POST", id + "?name=" + encodeURIComponent(t.name) + "&gain=" + (t.gain || 1)).then(function (r) {
      var p = Promise.resolve(); for (var i = 0; i < n; i++) (function (i) { p = p.then(function () { tell("Copying " + t.name + ", " + Math.round(i / n * 100) + "%"); return again(function () { return ask("PUT", id + "?up=" + encodeURIComponent(r.up) + "&part=" + (i + 1), f.slice(i * PART, (i + 1) * PART)); }, 3); }).then(function (x) { done.push(x); }); })(i);
      return p.then(function () { return ask("POST", id + "?up=" + encodeURIComponent(r.up), done); });
    }).then(function () { busy = false; t.far = id; tell("On every device"); return share(); }, function () { busy = false; tell("Copy stopped. Reload the page to try again"); });
  }
  function again(f, n) { return f().catch(function (e) { if (n < 2) throw e; return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return again(f, n - 1); }); }); }
  door(); list(); setInterval(keep, 1e4); addEventListener("pagehide", keep);
  if (window.indexedDB) open().then(function (d) { db = d; return store("readonly", function (s) { return s.getAll(); }); }).then(function (a) { tracks = a.concat(tracks); load(); list(); if (S && !rings && kind() === "focus") play(true); body.setAttribute("data-tracks", tracks.length); }).catch(function () {}).then(function () { if (key) unlock(decodeURIComponent(key[1])); else if (mineOn) far(); });

  /* ---- keep time ---- */
  /* the screen stays on during a session */
  var lock = null;
  function awake() { if (!navigator.wakeLock) return; if ((S || N) && !doc.hidden) { if (!lock) { lock = navigator.wakeLock.request("screen"); lock.catch(function () { lock = null; }); } } else if (lock) { lock.then(function (l) { l.release(); }, function () {}); lock = null; } }
  doc.addEventListener("visibilitychange", function () { lock = null; awake(); check(); });
  /* a worker counts, since a page at the back is slowed down */
  try { new Worker(URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},500)"], { type: "text/javascript" }))).onmessage = check; } catch (e) { setInterval(check, 500); }
  addEventListener("beforeunload", function (e) { if (S || N) e.preventDefault(); });
  /* from 9 pm to 5 am the page opens on sleep, and so does /timer/#sleep. A night that was reloaded waits for a touch: without it the browser keeps the bell silent */
  var h0 = new Date().getHours(); if (N) { S = null; set("sleep"); wakes(); } else set(!S && (location.hash === "#sleep" || h0 >= 21 || h0 < 5) ? "sleep" : "work");
  paint(); check(); offer();
})();
