/* KJ's website. It asks GitHub for the list of KJ's versions and nothing else; it doesn't count visitors or store anything.

   RELEASES: the releases of KJ's page on GitHub, by the page's number (the same list KJ updates itself from). A new release
   shows up here by itself. If GitHub doesn't answer, the page keeps the version that is written into index.html.
   A release has KJ-Version-<n>.exe and, from 1.7 on, KJ-Version-<n>-Rust.exe. Without the second one the page doesn't speak of Rust. */
var RELEASES = "https://api.github.com/repositories/1508986276/releases?per_page=30";

(function () {
  "use strict";
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var thrifty = !!(navigator.connection && navigator.connection.saveData);

  /* ---- the versions ---- */
  function key(tag) {
    var m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-beta\.(\d+))?$/.exec(tag || "");
    return m && [+m[1], +(m[2] || 0), +(m[3] || 0), m[4] === undefined ? 1 : 0, +(m[4] || 0)];
  }
  function versions(all) {
    var list = [];
    all.forEach(function (r) {
      var k = key(r.tag_name), main, rust;
      if (r.draft || !k) return;
      (r.assets || []).forEach(function (a) {
        var m = /^KJ-Version-(\d+(?:\.\d+){0,2})(-Rust)?\.exe$/.exec(a.name);
        if (!m || String(a.browser_download_url).indexOf("https://github.com/") !== 0) return;
        a.number = m[1];
        if (m[2]) rust = a; else main = a;
      });
      if (main) list.push({ key: k, number: main.number, main: main, rust: rust && rust.number === main.number ? rust : null, when: new Date(r.published_at), notes: r.body || "" });
    });
    return list.sort(function (a, b) {
      for (var i = 0; i < 5; i++) if (a.key[i] !== b.key[i]) return b.key[i] - a.key[i];
      return 0;
    });
  }
  function day(d) { return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  /* The points under "What changed" in a version's notes, as plain words. */
  function points(notes) {
    var part = notes.replace(/\r/g, "").split(/^##\s*What changed\s*$/im)[1];
    return !part ? [] : part.split(/^##/m)[0].replace(/\n[ \t]+(?=[^\s*-])/g, " ").split("\n").filter(function (l) { return /^[-*] /.test(l); }).slice(0, 8).map(function (l) {
      return l.slice(2).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "").trim();
    });
  }
  function put(kind, what, set) { $$("[data-" + kind + '~="' + what + '"]').forEach(set); }
  function file(kind, f, when) {
    put(kind, "link", function (e) { e.href = f.browser_download_url; });
    put(kind, "size", function (e) { e.textContent = (f.size / 1048576).toFixed(1) + " MB"; });
    put(kind, "date", function (e) { e.textContent = day(when); });
    put(kind, "sum", function (e) { e.textContent = (f.digest || "").replace("sha256:", "") || "The number is on KJ's GitHub page."; });
  }
  function link(parent, f, text) {
    var a = parent.appendChild(document.createElement("a"));
    a.href = f.browser_download_url;
    a.textContent = text;
  }
  function newest(list) {
    var v = list[0], news = v && points(v.notes);
    if (!v) return;
    put("new", "number", function (e) { e.textContent = v.number; });
    file("new", v.main, v.when);
    put("rust", "part", function (e) { e.hidden = !v.rust; });
    if (v.rust) file("rust", v.rust, v.when);
    put("new", "news", function (e) {
      if (!news.length) {   /* nothing written about it: the list in index.html stays only if it is about this version */
        if (v.number !== e.getAttribute("data-for")) e.parentNode.hidden = $('a[href="#new"]').hidden = true;
        return;
      }
      e.textContent = "";
      news.forEach(function (t) { e.appendChild(document.createElement("li")).textContent = t; });
    });
    $$("[data-only]").forEach(function (e) { e.hidden = e.getAttribute("data-only") !== v.number; });
    put("new", "older", function (e) {
      $$("li[data-v]", e).forEach(function (li) { if (list.some(function (o) { return o.number === li.getAttribute("data-v"); })) e.removeChild(li); });
      var first = $("li", e);
      list.slice(1).forEach(function (o) {
        var li = document.createElement("li"), names = li.appendChild(document.createElement("div"));
        link(names, o.main, "KJ Version " + o.number);
        if (o.rust) { names.appendChild(document.createTextNode(" ")); link(names, o.rust, "Rust"); }
        li.appendChild(document.createElement("span")).textContent = day(o.when);
        e.insertBefore(li, first);
      });
    });
    pill();
  }
  if (window.fetch) fetch(RELEASES).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (all) { newest(versions(all)); }).catch(function () {});

  /* ---- the clips: they run while you can see them, and each has a button to stop it ---- */
  var PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 3.2v13.6c0 .6.7 1 1.2.7l10.6-6.8c.5-.3.5-1 0-1.4L6.7 2.5c-.5-.3-1.2.1-1.2.7z"/></svg>';
  var STOP = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4.5" y="3" width="4" height="14" rx="1.2"/><rect x="11.5" y="3" width="4" height="14" rx="1.2"/></svg>';
  function button(box, press, name) {
    var b = box.appendChild(document.createElement("button"));
    b.type = "button";
    b.addEventListener("click", press);
    return function (on) {
      b.className = on ? "play" : "play paused";
      b.innerHTML = on ? STOP : PLAY;
      b.setAttribute("aria-label", (on ? "Stop the clip: " : "Play the clip: ") + name());
    };
  }
  function run(v, failed) { var p = v.play(); if (p && p.catch) p.catch(failed || function () {}); }
  function watch(e, part, set) {
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { set(es[es.length - 1].isIntersecting); }, { threshold: part }).observe(e);
    else set(true);
  }
  $$("video").forEach(function (v) {
    v.controls = false;
    v.muted = true;
    if (v.closest(".window")) return;
    var stopped = calm.matches || thrifty, title = $("h3", v.closest("figure")) || $("h2", v.closest("section")), sharp = v.getAttribute("data-poster");
    if (v.hidden) {   /* its picture stands behind it until it runs */
      v.hidden = false;
      v.addEventListener("playing", function () { v.classList.add("runs"); });
    }
    if (sharp && innerWidth > 760 && innerHeight > 500 && window.IntersectionObserver) {   /* the page comes with small pictures; large screens get the sharp one shortly before it is seen */
      var near = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { v.poster = sharp; near.disconnect(); } }, { rootMargin: "1200px" });
      near.observe(v);
    }
    function press() { stopped = !v.paused; if (stopped) v.pause(); else run(v, show); }
    var draw = button(v.parentNode, press, function () { return title ? title.textContent : "KJ"; });
    function show() { draw(!v.paused); }
    v.addEventListener("click", press);
    ["play", "pause"].forEach(function (n) { v.addEventListener(n, show); });
    show();
    watch(v, .35, function (seen) { if (!seen) v.pause(); else if (!stopped) run(v, show); });
  });

  /* ---- inside KJ: one window, and KJ's bar under it. It goes from page to page by itself until you choose one ---- */
  (function () {
    var win = $(".window"), bar = $(".tabs"), glow = $(".glow");
    if (!win || !bar || !glow) return;
    var tabs = $$("button", bar), rooms = $$(".place", win), at = document.createElement("span");
    var now = -1, stopped = calm.matches || thrifty, seen = false, chosen = false, pen = glow.getContext("2d"), last = 0;
    at.className = "at";
    at.setAttribute("aria-hidden", "true");
    bar.insertBefore(at, bar.firstChild);
    bar.hidden = false;
    win.classList.add("live");
    rooms.forEach(function (r) { r.setAttribute("role", "tabpanel"); });
    var stage = win.appendChild(document.createElement("div"));
    stage.className = "stage";
    var draw = button(stage, press, function () { return $("h3", rooms[now]).textContent; });
    function film() { return $("video", rooms[now]); }
    function place() { var b = tabs[now]; at.style.width = b.offsetWidth + "px"; at.style.transform = "translateX(" + b.offsetLeft + "px)"; }
    function press() { stopped = !film().paused; if (stopped) film().pause(); else run(film(), show); }
    function show() { draw(!film().paused); }
    function go(i, focus) {
      if (i === now) { if (stopped) press(); return; }
      var before = now < 0 ? null : film();
      now = i;
      rooms.forEach(function (r, n) { r.classList.toggle("on", n === i); });
      tabs.forEach(function (b, n) { b.setAttribute("aria-selected", n === i ? "true" : "false"); b.tabIndex = n === i ? 0 : -1; });
      if (focus) tabs[i].focus();
      place();
      at.style.setProperty("--done", 0);
      if (before) {
        before.pause();
        setTimeout(function () { if (film() !== before) { before.classList.remove("runs"); if (before.readyState) before.currentTime = 0; } }, 460);
      }
      if (seen && !stopped) run(film(), show);
      show();
      light();
    }
    /* the light around the window has the colours of what is in it */
    function light() {
      var v = film(), pic = v.classList.contains("runs") && v.readyState > 1 ? v : $("img", rooms[now]);
      if (pic.complete === false || pic.naturalWidth === 0) return;
      pen.globalAlpha = .3;
      pen.drawImage(pic, 0, 0, glow.width, glow.height);
    }
    function tick(t) {
      var v = film();
      if (v.duration) at.style.setProperty("--done", (v.currentTime / v.duration).toFixed(4));
      if (t - last > 90) { last = t; light(); }
      if (!chosen && v.duration && v.currentTime > v.duration * .5) $("video", rooms[(now + 1) % rooms.length]).preload = "auto";
      if (!v.paused) requestAnimationFrame(tick);
    }
    rooms.forEach(function (r, i) {
      var v = $("video", r), pic = $("img", r);
      v.addEventListener("click", press);
      v.addEventListener("playing", function () { v.classList.add("runs"); if (i === now) requestAnimationFrame(tick); });
      ["play", "pause"].forEach(function (n) { v.addEventListener(n, function () { if (i === now) show(); }); });
      v.addEventListener("ended", function () { if (i !== now) return; if (chosen) run(v, show); else go((now + 1) % rooms.length); });
      pic.addEventListener("load", function () { if (i === now) for (var n = 0; n < 9; n++) light(); });
    });
    tabs.forEach(function (b, i) { b.addEventListener("click", function () { chosen = true; go(i); }); });
    bar.addEventListener("keydown", function (e) {
      var n = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      chosen = true;
      go((n + tabs.length) % tabs.length, true);
    });
    bar.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) chosen = true; });   /* somebody is here with the keyboard: the page stays */
    addEventListener("resize", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    go(0);
    watch(stage, .3, function (s) { seen = s; if (!s) film().pause(); else if (!stopped) run(film(), show); });
  })();

  /* ---- the spray: numbers and lines run with the film. Measured in the two recordings, 20 times a second, in points of a screen 1080 high ---- */
  var SPRAY = { off: [0,6,5,16,30,35,48,54,69,71,84,104,113,123,137,153,164,183,199,211,224,235,253,259,273,286,298,316,325,343,359,367,381,394,414,435,442,454,467,491,501,520,540,552,568,581,596,607,622,631,645,665,678,691,704,716,736,753,767,787,797,808,823,848,866,876,885,900],
    on: [0,-8,-4,-5,-13,-8,-5,-12,-7,-13,-6,-1,-5,-1,-5,-7,-12,-10,-8,-15,-6,-4,-3,-1,-6,0,-7,-5,-14,-10,-5,-14,-6,-3,-3,-6,-4,2,-3,5,4,6,3,3,16,12,16,10,10,21,7,18,16,18,22,22,32,26,26,25,28,32,28,31,32,30,40,33] };
  var race = $(".spray video"), until = $("#so-far rect"), climbs = $$("[data-climb]");
  function at(v, t) {   /* the highest so far, as a part of the screen's height */
    var i = Math.min(v.length - 1, Math.floor((t - .45) / .05)), top = 0;
    for (; i >= 0; i--) top = Math.max(top, v[i]);
    return Math.round(top / 10.8) + "%";
  }
  function step() {
    var t = race.currentTime;
    until.setAttribute("width", Math.min(1000, t / 4.25 * 1000));
    climbs.forEach(function (e) { var s = at(SPRAY[e.getAttribute("data-climb")], t); if (e.textContent !== s) e.textContent = s; });
    if (!race.paused) requestAnimationFrame(step);
  }
  if (race && until) {
    race.addEventListener("play", function () { requestAnimationFrame(step); });
    race.addEventListener("seeked", step);
  }

  /* ---- the bar: the glass piece slides to where you are, as in KJ ---- */
  var nav = $(".bar nav"), here = nav.insertBefore(document.createElement("span"), nav.firstChild), now = null;
  here.className = "here glass";
  here.setAttribute("aria-hidden", "true");
  function pill() {
    var on = now && now.offsetWidth;
    here.style.opacity = on ? 1 : 0;
    if (on) { here.style.width = now.offsetWidth + "px"; here.style.transform = "translateX(" + now.offsetLeft + "px)"; }
  }
  var places = $$("a", nav).map(function (a) { return { a: a, part: $(a.getAttribute("href")) }; }).filter(function (p) { return p.part; }), waiting = false;
  function where() {
    waiting = false;
    var line = innerHeight * .45, found = null;
    places.forEach(function (p) { var r = p.part.getBoundingClientRect(); if (r.top <= line && r.bottom > line) found = p.a; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) found = places[places.length - 1].a;
    if (found === now) return;
    if (now) now.removeAttribute("aria-current");
    now = found;
    if (now) now.setAttribute("aria-current", "true");
    pill();
  }
  function look() { if (!waiting) { waiting = true; requestAnimationFrame(where); } }
  addEventListener("scroll", look, { passive: true });
  addEventListener("resize", function () { pill(); look(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pill);
  where();

  /* ---- the light on the glass edges follows the mouse ---- */
  if (window.matchMedia("(hover: hover)").matches && !calm.matches) {
    var shine = $$("[data-shine]"), mx = 0, my = 0, due = false;
    var light = function () {
      due = false;
      shine.map(function (e) { return { e: e, r: e.getBoundingClientRect() }; }).forEach(function (o) {
        if (o.r.bottom < -200 || o.r.top > innerHeight + 200) return;
        o.e.style.setProperty("--x", Math.round(mx - o.r.left) + "px");
        o.e.style.setProperty("--y", Math.round(my - o.r.top) + "px");
      });
    };
    addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; if (!due) { due = true; requestAnimationFrame(light); } }, { passive: true });
  }

  /* ---- the guns: the arrows, dragging with the mouse, and the names that move a little slower than the guns ---- */
  (function () {
    var row = $(".rack ul"), turn = $(".turn");
    if (!row || !turn || !$("li", row)) return;
    var guns = $$("li", row), arrows = $$("button", turn), due = false, mid = 0, from = null, goal = null, rest = 0;   /* goal: the gun the row is sliding to, so quick clicks add up */
    turn.hidden = false;
    function step(d) {
      goal = Math.max(0, Math.min(guns.length - 1, (goal === null ? mid : goal) + d));
      var g = guns[goal];
      still();
      row.scrollTo({ left: g.offsetLeft - (row.clientWidth - g.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" });
    }
    function still() { clearTimeout(rest); rest = setTimeout(function () { goal = null; }, 200); }
    function draw() {
      due = false;
      var c = row.scrollLeft + row.clientWidth / 2, w = guns[0].offsetWidth, best = 9;
      guns.forEach(function (g, i) {
        var p = (g.offsetLeft + w / 2 - c) / w, a = Math.min(1, Math.abs(p));
        if (Math.abs(p) < best) { best = Math.abs(p); mid = i; }
        if (Math.abs(p) > 1.6) return;
        g.style.setProperty("--a", calm.matches ? 0 : a.toFixed(3));
        g.style.setProperty("--p", calm.matches ? 0 : Math.max(-1, Math.min(1, p)).toFixed(3));
      });
      arrows[0].setAttribute("aria-disabled", mid === 0);
      arrows[1].setAttribute("aria-disabled", mid === guns.length - 1);
    }
    function later() { if (!due) { due = true; requestAnimationFrame(draw); } }
    row.addEventListener("scroll", function () { later(); still(); }, { passive: true });
    addEventListener("resize", later);
    arrows[0].addEventListener("click", function () { step(-1); });
    arrows[1].addEventListener("click", function () { step(1); });
    row.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    });
    row.addEventListener("pointerdown", function (e) { goal = null; if (e.pointerType === "mouse" && e.button === 0) from = { x: e.clientX, left: row.scrollLeft, mid: mid }; });
    addEventListener("pointermove", function (e) {
      if (!from) return;
      if (Math.abs(e.clientX - from.x) > 4) row.classList.add("drag");
      row.scrollLeft = from.left - (e.clientX - from.x);
    });
    addEventListener("pointerup", function (e) {
      if (!from) return;
      var d = e.clientX - from.x, was = from.mid;
      from = null;
      if (!row.classList.contains("drag")) return;
      if (Math.abs(d) > 60 && mid === was) mid = Math.max(0, Math.min(guns.length - 1, was + (d < 0 ? 1 : -1)));
      goal = null;
      step(0);
      setTimeout(function () { row.classList.remove("drag"); }, 420);
    });
    draw();
  })();

  /* ---- automatic sprint as keys. Your own W works too, while you can see them ---- */
  (function () {
    var box = $(".sprint");
    if (!box) return;
    var say = $("[data-say]", box), caps = {}, seen = false, hand = false, i = 0, timer = 0;
    $$("[data-key]", box).forEach(function (g) { caps[g.getAttribute("data-key")] = g; });
    var show = [["", "Hold W, and KJ holds Shift.", 1100], ["w", "Hold W, and KJ holds Shift.", 90], ["w shift", "Hold W, and KJ holds Shift.", 2300], ["w aim", "You aim: KJ lets go.", 1700], ["w", "You stop aiming.", 250], ["w shift", "A quarter of a second later you sprint again.", 2300]];
    function light(keys, words) {
      for (var k in caps) caps[k].classList.toggle("lit", keys.split(" ").indexOf(k) >= 0);
      if (words && say.textContent !== words) say.textContent = words;
    }
    function next() {
      clearTimeout(timer);
      if (!seen || hand) return;
      light(show[i][0], show[i][1]);
      timer = setTimeout(next, show[i][2]);
      i = (i + 1) % show.length;
    }
    if (calm.matches) { light("w shift"); return; }
    watch(box, .6, function (s) { seen = s; hand = false; next(); });
    addEventListener("keydown", function (e) {
      if (!seen || e.ctrlKey || e.metaKey || e.altKey || (e.key !== "w" && e.key !== "W")) return;
      hand = true;
      clearTimeout(timer);
      light("w shift", show[1][1]);
    });
    addEventListener("keyup", function (e) {
      if (!hand || (e.key !== "w" && e.key !== "W")) return;
      light("");
      timer = setTimeout(function () { hand = false; i = 0; next(); }, 1200);
    });
  })();

  /* ---- WhatsApp, always in reach, but not over the first picture, the two downloads and the contacts ---- */
  (function () {
    var chat = $(".chat"), over = {};
    if (!chat) return;
    [[".hero", .25], [".panels", .12], ["#contact", .12]].forEach(function (p) {
      var e = $(p[0]);
      if (e) watch(e, p[1], function (s) { over[p[0]] = s; chat.classList.toggle("away", !!(over[".hero"] || over[".panels"] || over["#contact"])); });
    });
  })();

  /* ---- copy the number or the Discord name ---- */
  var toast = $(".toast"), gone = 0;
  function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(gone); gone = setTimeout(function () { toast.classList.remove("on"); }, 1800); }
  $$("[data-copy]").forEach(function (b) {
    b.hidden = false;
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-copy");
      if (!navigator.clipboard) { say(t); return; }
      navigator.clipboard.writeText(t).then(function () { say("Copied: " + t); }, function () { say(t); });
    });
  });
})();
