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
    return !part ? [] : part.split(/^##/m)[0].split("\n").filter(function (l) { return /^[-*] /.test(l); }).slice(0, 8).map(function (l) {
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
  $$("video").forEach(function (v) {
    var hero = !!v.closest(".film"), box = hero ? $(".show") : v.parentNode, b = document.createElement("button"), stopped = calm.matches || thrifty, seen = false;
    v.controls = false;
    v.muted = true;
    b.type = "button";
    b.className = "play";
    if (!hero || !calm.matches) box.appendChild(b);
    function show() {
      var on = !v.paused;
      b.innerHTML = on ? STOP : PLAY;
      b.classList.toggle("paused", !on);
      b.setAttribute("aria-label", on ? "Stop the clip" : "Play the clip");
    }
    function run() { var p = v.play(); if (p && p.catch) p.catch(show); }
    function press() { stopped = !v.paused; if (stopped) v.pause(); else run(); }
    b.addEventListener("click", press);
    if (!hero) v.addEventListener("click", press);
    ["play", "pause"].forEach(function (n) { v.addEventListener(n, show); });
    if (stopped) { v.autoplay = false; v.pause(); }
    show();
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      seen = es[es.length - 1].isIntersecting;
      if (!seen) v.pause(); else if (!stopped) run();
    }, { threshold: hero ? .15 : .35 }).observe(v);
  });

  /* ---- the bar: the glass piece slides to where you are, as in KJ ---- */
  var nav = $(".bar nav"), here = nav.insertBefore(document.createElement("span"), nav.firstChild), now = null;
  here.className = "here glass";
  here.setAttribute("aria-hidden", "true");
  function pill() {
    var on = now && now.offsetWidth;
    here.style.opacity = on ? 1 : 0;
    if (on) { here.style.width = now.offsetWidth + "px"; here.style.transform = "translateX(" + now.offsetLeft + "px)"; }
  }
  var places = $$("a", nav).map(function (a) { return { a: a, part: $(a.getAttribute("href")) }; }), waiting = false;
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

  /* ---- copy the Discord name ---- */
  var toast = $(".toast"), gone = 0;
  function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(gone); gone = setTimeout(function () { toast.classList.remove("on"); }, 1800); }
  $$("[data-copy]").forEach(function (b) {
    b.hidden = false;
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-copy");
      if (!navigator.clipboard) { say("The name is " + t); return; }
      navigator.clipboard.writeText(t).then(function () { say("Copied: " + t); }, function () { say("The name is " + t); });
    });
  });
})();
