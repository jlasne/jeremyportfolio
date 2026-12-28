/* /timer. A clock, a session cut in rounds by plan.js, music and a bell. What is left is never shown.
   The music and the quotes stay in this browser: nothing is sent anywhere. */
(function () {
  var doc = document, root = doc.documentElement, body = doc.body, q = function (s) { return doc.querySelector(s); }, MIN = 6e4;
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem("timer." + k)); return v === null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem("timer." + k, JSON.stringify(v)); } catch (e) {} }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function hour(t) { var d = new Date(t); return two(d.getHours()) + ":" + two(d.getMinutes()); }

  q(".theme").addEventListener("click", function () { var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} });

  /* ---- the clock, and its two lenses ---- */
  var clock = q(".clock"), shown = "", lens = q(".glass");
  function face() {
    var s = hour(Date.now()); if (s === shown) return; shown = s; clock.setAttribute("datetime", s); clock.setAttribute("aria-label", s);
    doc.querySelectorAll(".digits").forEach(function (d) { d.querySelectorAll("b").forEach(function (b, i) { b.textContent = s.replace(":", "")[i]; }); });
    ahead();
  }
  function cut() {
    var e = clock.clientWidth / 2.94, c = function (x) { var r = .42 * e; return "M" + (x * e - r) + " " + .5 * e + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; };
    lens.style.clipPath = 'path("' + c(.93) + c(2.01) + '")';
  }
  cut(); if (window.ResizeObserver) new ResizeObserver(cut).observe(clock); else addEventListener("resize", cut);

  /* ---- before: the time ahead. Either a length, or an hour to stop at ---- */
  var LOW = 25, HIGH = 600, mins = get("mins", 120), want = get("want", 40), fixed = 0, end = q(".end"), long = q(".ahead"), len = q(".want");
  function words4(m) { return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + two(m % 60) : ""); }
  function fill(s, list, on) { if (list.indexOf(on) < 0) list = list.concat(on).sort(function (a, b) { return a - b; }); if (s.dataset.k !== list.join()) { s.dataset.k = list.join(); s.textContent = ""; list.forEach(function (m) { s.add(new Option(words4(m), m)); }); } s.value = on; }
  function ahead() {
    if (S) return; var now = Date.now(), m = mins;
    if (fixed) { m = Math.round((fixed - now) / MIN); if (m < LOW) { fixed = 0; m = mins; } }
    if (doc.activeElement !== long) fill(long, [30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480], m);
    if (doc.activeElement !== end) end.value = hour(fixed || now + mins * MIN);
    if (doc.activeElement !== len) fill(len, [25, 30, 35, 40, 45, 50, 55, 60], want);
  }
  long.addEventListener("change", function () { mins = +long.value; fixed = 0; put("mins", mins); long.blur(); note(""); ahead(); });
  len.addEventListener("change", function () { want = +len.value; put("want", want); len.blur(); });
  end.addEventListener("change", function () {
    if (!end.value) return; var p = end.value.split(":"), d = new Date(); d.setHours(+p[0], +p[1], 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1);
    var m = (d - Date.now()) / MIN; if (m < LOW || m > HIGH) { fixed = 0; note(m < LOW ? "At least 25 minutes from now" : "At most 10 hours from now"); } else { fixed = +d; note(""); } ahead();
  });
  end.addEventListener("blur", ahead);

  /* ---- the session. S: { end, list: [{ k, at }], i, did, paused } , "at" is the moment a part ends ---- */
  var S = get("run", null), over = false;
  if (S && (!S.list || S.end < Date.now())) S = null;
  function lay(from, parts) { var t = from; return parts.map(function (p) { t += p.d * MIN; return { k: p.k, at: t }; }); }
  function kind() { return !S ? (over ? "done" : "idle") : S.paused ? "paused" : S.list[S.i].k; }
  function save() { put("run", S); }
  function start() {
    var now = Date.now(), to = fixed || now + mins * MIN; over = false; S = { end: to, i: 0, did: 0, from: now, paused: 0, list: lay(now, rhythm.plan((to - now) / MIN, want)) };
    save(); sound(); play(true); quote(1); paint();
  }
  function stop(done) { S = null; fixed = 0; over = !!done; save(); hush(); play(false); paint(); face(); ahead(); }
  /* the next part starts now. On time, the plan holds; after a skip or a pause, the rest is drawn again up to the same hour */
  function turn(late) {
    var now = Date.now(), was = S.list[S.i];
    if (was.k === "focus") S.did++;
    if (late) {
      var rest = was.k === "focus", tail = lay(now, rhythm.tail((S.end - now) / MIN, want, rest, (now - S.from) / MIN)); if (!tail.length) return finish();
      S.list = S.list.slice(0, S.i + 1).concat(tail);
    }
    S.i++; if (S.i >= S.list.length) return finish(); S.from = now; save();
  }
  function finish() { stop(true); bell("done"); }
  function enter(ring) { if (!S) return; var k = kind(); play(k === "focus"); if (ring) bell(k); quote(1); paint(); }
  function check() {
    face(); if (!S || S.paused) return; var n = 0;
    while (S && Date.now() >= S.list[S.i].at && n++ < 99) turn(false);
    if (S && n) enter(true);
  }
  function skip() { hush(); turn(true); enter(false); }
  function hold() {
    var now = Date.now(); hush(); sound();
    if (!S.paused) { S.paused = now; play(false); }
    else {
      if (now >= S.end) return finish();
      /* the part goes on where it stood, what follows is drawn again: the hour stays the same */
      var p = S.list[S.i], left = p.at - S.paused; S.from += now - S.paused; S.paused = 0; p.at = Math.min(now + left, S.end);
      if (S.end - p.at < 5 * MIN) p.at = S.end;
      S.list = S.list.slice(0, S.i + 1).concat(p.at < S.end ? lay(p.at, rhythm.tail((S.end - p.at) / MIN, want, p.k === "focus", (p.at - S.from) / MIN)) : []);
      play(p.k === "focus");
    }
    save(); paint();
  }
  q(".go").addEventListener("click", function () { if (S) hold(); else if (over) { over = false; paint(); ahead(); } else start(); });
  q(".skip").addEventListener("click", function () { sound(); skip(); }); q(".quit").addEventListener("click", function () { stop(false); });

  var SAY = { idle: "", focus: "Focus until ", rest: "Rest. I call you back", paused: "Paused, still until ", done: "Done. Well worked" }, GO = { idle: "Start", focus: "Pause", rest: "Pause", paused: "Go on", done: "New session" };
  function note(t) { q(".note").textContent = t; }
  function paint() {
    var k = kind(); body.setAttribute("data-s", k); q(".state").textContent = SAY[k] + (k === "focus" || k === "paused" ? hour(S.end) : ""); q(".go").textContent = GO[k]; doc.title = (k === "idle" ? "Timer" : k[0].toUpperCase() + k.slice(1)) + " · Jeremy Lasne"; awake();
    if (!S) return; q(".skip").textContent = S.list[S.i].k === "focus" ? "Rest now" : "Back to work"; q(".skip").hidden = !!S.paused;
    var h = "", n = S.did, all = n + S.list.slice(S.i).filter(function (p) { return p.k === "focus"; }).length, on = S.list[S.i].k === "focus";
    for (var i = 0; i < all; i++) h += '<i class="' + (i < n ? "did" : i === n && on ? "now" : "") + '"></i>';
    q(".dots").innerHTML = h; q(".dots").setAttribute("aria-label", n + " of " + all + " rounds done");
  }

  /* ---- the bell: small bars struck one after the other. A tap anywhere stops it ---- */
  var ac = null, out, late = [], vb = get("bell", 70), hum;
  function sound() {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ac) {
      ac = new A(); out = ac.createGain(); out.connect(ac.destination);
      /* far too soft to hear: it keeps the page awake in a tab at the back */
      hum = ac.createOscillator(); var g = ac.createGain(); hum.frequency.value = 60; g.gain.value = .0004; hum.connect(g); g.connect(ac.destination); hum.start();
    }
    if (ac.state !== "running") ac.resume();
  }
  function bar(f, t, v, len) { [[1, 1], [3.93, .22], [9.2, .06]].forEach(function (p) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * p[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * p[1], t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len / Math.sqrt(p[0])); o.connect(g); g.connect(out); o.start(t); o.stop(t + len); late.push(o); }); }
  /* rest: three notes going down, twice. focus: four going up, six times, louder each time. done: a small tune */
  var TUNE = { rest: [[784, 659, 523], .34, 2, 2.6], focus: [[523, 659, 784, 1047], .17, 6, 2.2], done: [[523, 659, 784, 1047, 784, 1047, 1319], .2, 2, 3.4] };
  function bell(k) {
    var u = TUNE[k]; if (!u) return; sound(); if (!ac) return; hush(); out.gain.cancelScheduledValues(0); out.gain.setValueAtTime(Math.pow(vb / 100, 1.6) * .9, ac.currentTime);
    for (var n = 0; n < u[2]; n++) u[0].forEach(function (f, i) { bar(f, ac.currentTime + .08 + n * u[3] + i * u[1], k === "focus" ? Math.min(.75, .4 + n * .1) : .5, 1.9); });
    if (navigator.vibrate) try { navigator.vibrate(k === "focus" ? [300, 150, 300, 150, 300] : [250]); } catch (e) {}
  }
  function hush() { late.forEach(function (o) { try { o.stop(); } catch (e) {} }); late = []; }
  addEventListener("pointerdown", function (e) { if (S) sound(); if (!e.target.closest(".ring, .vb")) hush(); if (S && kind() === "focus" && song.paused && blocked) play(true); }, true);
  q(".vb").value = vb; q(".vb").addEventListener("input", function () { vb = +this.value; put("bell", vb); }); q(".vb").addEventListener("change", function () { bell("rest"); }); q(".ring").addEventListener("click", function () { bell("focus"); });

  /* ---- the music: files kept in this browser ---- */
  var song = q("audio"), tracks = [], cur = get("track", 0), vm = get("vol", 50), url = "", loaded = 0, blocked = false, fade = 0, db = null, wish = false;
  function level() { var t = tracks.filter(function (t) { return t.id === cur; })[0]; return Math.min(1, Math.pow(vm / 100, 1.6) * (t && t.gain || 1)); }
  function open() { return new Promise(function (ok, no) { var r = indexedDB.open("timer", 1); r.onupgradeneeded = function () { r.result.createObjectStore("tracks", { keyPath: "id" }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); }
  function store(mode, f) { return new Promise(function (ok, no) { if (!db) return no(); var t = db.transaction("tracks", mode), r = f(t.objectStore("tracks")); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = no; }); }
  function load() {
    var t = tracks.filter(function (t) { return t.id === cur; })[0] || tracks[0]; if (!t) { loaded = 0; song.removeAttribute("src"); return false; } cur = t.id; if (loaded === cur) return true;
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(t.file); song.src = url; loaded = cur; var at = get("at." + cur, 0); if (at) song.addEventListener("loadedmetadata", function () { if (at < song.duration - 5) song.currentTime = at; }, { once: true }); return true;
  }
  function ramp(to, then) { clearInterval(fade); var from = song.volume, n = 0; fade = setInterval(function () { n++; song.volume = Math.max(0, Math.min(1, from + (to - from) * n / 25)); if (n >= 25) { clearInterval(fade); if (then) then(); } }, 60); }
  function play(on) {
    wish = on; blocked = false; if (on) { if (!load()) return; if (song.paused) song.volume = 0; var p = song.play(); if (p) p.then(function () { ramp(level()); }, function () { blocked = true; }); }
    else if (!song.paused) ramp(0, function () { song.pause(); });
    knob();
  }
  function title() { var t = tracks.filter(function (t) { return t.id === cur; })[0]; q(".name").textContent = t ? t.name : "Add music"; }
  function knob() { var b = q(".pp"), on = wish && !!tracks.length; b.classList.toggle("on", on); b.setAttribute("aria-label", on ? "Pause the music" : "Play the music"); }
  function list() {
    var u = q(".tracks"); u.textContent = ""; title(); tracks.forEach(function (t) {
      var li = doc.createElement("li"), a = doc.createElement("button"), x = doc.createElement("button"); li.className = t.id === cur ? "on" : ""; a.type = x.type = "button"; a.className = "pick"; a.textContent = a.title = t.name; if (t.id === cur) a.setAttribute("aria-current", "true"); x.className = "out"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Remove " + t.name);
      a.addEventListener("click", function () { if (cur !== t.id) keep(); cur = t.id; put("track", cur); list(); play(true); });
      x.addEventListener("click", function () { if (!confirm("Remove " + t.name + " from this browser?")) return; if (loaded === t.id) { song.pause(); loaded = 0; wish = false; } tracks = tracks.filter(function (o) { return o !== t; }); store("readwrite", function (s) { return s.delete(t.id); }).catch(function () {}); if (cur === t.id) cur = tracks[0] ? tracks[0].id : 0; list(); knob(); });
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
        var t = { id: Date.now() + n, name: f.name.replace(/\.[a-z0-9]+$/i, "").replace(/\s+/g, " ").trim(), file: f, gain: g }; tracks.push(t); if (!cur || tracks.length === 1) { cur = t.id; put("track", cur); } list();
        return store("readwrite", function (s) { return s.put(t); }).catch(function () { note("Not enough room to keep " + t.name + ": it plays until you close the page"); });
      });
    }, Promise.resolve()).then(function () { box.value = ""; if (first && S && kind() === "focus") play(true); body.setAttribute("data-tracks", tracks.length); });
  });
  q(".pp").addEventListener("click", function () { if (!tracks.length) return q(".music").showModal(); play(!(wish && !song.paused)); });
  q(".vm").value = vm; q(".vm").addEventListener("input", function () { vm = +this.value; put("vol", vm); clearInterval(fade); song.volume = level(); });
  q(".name").addEventListener("click", function () { q(".music").showModal(); }); q(".new").addEventListener("click", function () { q(".quotes").showModal(); });
  doc.querySelectorAll("dialog").forEach(function (d) { d.addEventListener("click", function (e) { if (e.target === d || e.target.closest(".x")) d.close(); }); });
  list(); setInterval(keep, 1e4); addEventListener("pagehide", keep);
  if (window.indexedDB) open().then(function (d) { db = d; return store("readonly", function (s) { return s.getAll(); }); }).then(function (a) { tracks = a.concat(tracks); load(); list(); if (S && kind() === "focus") play(true); body.setAttribute("data-tracks", tracks.length); }).catch(function () {});

  /* ---- the quotes ---- */
  var BASE = [["How we spend our days is, of course, how we spend our lives.", "Annie Dillard"], ["It is not that we have a short time to live, but that we waste a lot of it.", "Seneca"], ["A journey of a thousand miles begins with a single step.", "Lao Tzu"], ["Well begun is half done.", "Greek proverb"]];
  var words = get("words", BASE), at = get("word", 0), form = q(".quotes form");
  function quote(d) { var w = ["Add your first quote", ""]; if (words.length) { at = (at + d + words.length) % words.length; put("word", at); w = words[at]; } q(".line").textContent = w[0]; q(".who").textContent = w[1]; q(".del").hidden = !words.length; }
  q(".next").addEventListener("click", function () { if (words.length) quote(1); else q(".quotes").showModal(); });
  q(".del").addEventListener("click", function () { if (!confirm("Remove this quote?")) return; words.splice(at, 1); put("words", words); at = 0; quote(0); });
  form.addEventListener("submit", function (e) { e.preventDefault(); var t = form.querySelector("textarea"), w = form.querySelector("input"); if (!t.value.trim()) return; words.push([t.value.trim(), w.value.trim()]); put("words", words); at = words.length - 1; quote(0); form.reset(); q(".quotes").close(); });

  /* ---- keep time ---- */
  /* the screen stays on during a session */
  var lock = null;
  function awake() { if (!navigator.wakeLock) return; if (S && !S.paused && !doc.hidden) { if (!lock) { lock = navigator.wakeLock.request("screen"); lock.catch(function () { lock = null; }); } } else if (lock) { lock.then(function (l) { l.release(); }, function () {}); lock = null; } }
  doc.addEventListener("visibilitychange", function () { lock = null; awake(); check(); });
  /* a worker counts, since a page at the back is slowed down */
  try { new Worker(URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},500)"], { type: "text/javascript" }))).onmessage = check; } catch (e) { setInterval(check, 500); }
  addEventListener("beforeunload", function (e) { if (S && !S.paused) e.preventDefault(); });
  quote(0); paint(); check(); ahead();
})();
