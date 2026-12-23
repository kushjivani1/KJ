/* KJ's website. It asks GitHub for the list of KJ's versions and nothing else; it doesn't count visitors or store anything.

   RELEASES: the releases of KJ's page on GitHub, by the page's number (the same list KJ updates itself from). A new release
   shows up here by itself. If GitHub doesn't answer, the page keeps the version that is written into index.html. */
var RELEASES = "https://api.github.com/repositories/1508986276/releases?per_page=30";

(function () {
  "use strict";
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* the newest version */
  function key(tag) {
    var m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-beta\.(\d+))?$/.exec(tag || "");
    return m && [+m[1], +(m[2] || 0), +(m[3] || 0), m[4] === undefined ? 1 : 0, +(m[4] || 0)];
  }
  function versions(all) {
    var list = [];
    all.forEach(function (r) {
      var k = key(r.tag_name);
      var f = (r.assets || []).filter(function (a) { return /^KJ-Version-\d+(\.\d+){0,2}\.exe$/.test(a.name) && a.browser_download_url.indexOf("https://github.com/") === 0; })[0];
      if (!r.draft && k && f) list.push({ key: k, name: "Version " + f.name.slice(11, -4), file: f, when: new Date(r.published_at), notes: r.body || "" });
    });
    return list.sort(function (a, b) {
      for (var i = 0; i < 5; i++) if (a.key[i] !== b.key[i]) return b.key[i] - a.key[i];
      return 0;
    });
  }
  function day(d) { return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  /* The points under "What changed" in a version's notes, as plain words. */
  function points(notes) {
    var part = notes.replace(/\r/g, "").split(/^##\s*What changed\s*$/im)[1];
    return !part ? [] : part.split(/^##/m)[0].split("\n").filter(function (l) { return /^[-*] /.test(l); }).slice(0, 5).map(function (l) {
      return l.slice(2).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "").trim();
    });
  }
  function put(what, set) { $$('[data-new~="' + what + '"]').forEach(set); }
  function newest(list) {
    var v = list[0], news = v && points(v.notes);
    if (!v) return;
    put("link", function (e) { e.href = v.file.browser_download_url; });
    put("button", function (e) { e.textContent = "Download " + v.name; });
    put("title", function (e) { e.textContent = "KJ " + v.name; });
    put("size", function (e) { e.textContent = (v.file.size / 1048576).toFixed(1) + " MB"; });
    put("date", function (e) { e.textContent = day(v.when); });
    put("sum", function (e) { e.textContent = (v.file.digest || "").replace("sha256:", "") || "is on the GitHub page"; });
    put("news", function (e) {
      e.parentNode.hidden = !news.length;
      e.textContent = "";
      news.forEach(function (t) { e.appendChild(document.createElement("li")).textContent = t; });
    });
    put("older", function (e) {
      list.slice(1).reverse().forEach(function (o) {
        var li = document.createElement("li"), a = li.appendChild(document.createElement("a"));
        a.href = o.file.browser_download_url;
        a.textContent = "KJ " + o.name;
        li.appendChild(document.createElement("span")).textContent = day(o.when);
        e.insertBefore(li, e.firstChild);
      });
    });
  }
  if (window.fetch) fetch(RELEASES).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (all) { newest(versions(all)); }).catch(function () {});

  /* the menu on a phone */
  var menu = $(".menu-btn"), nav = $("#nav");
  function setMenu(open) { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });

  /* the clips behind the title, in turn */
  var film = $(".hero-film video"), stop = $(".film-btn"), reels = ["clips/bg-zoom.mp4", "clips/bg-recoil.mp4"], at = 0, held = false;
  function roll() { var p = film.play(); if (p && p.catch) p.catch(function () {}); }
  if (!calm) {
    film.src = reels[0];
    film.addEventListener("ended", function () { at = (at + 1) % reels.length; film.src = reels[at]; roll(); });
    stop.hidden = false;
    stop.addEventListener("click", function () {
      held = !held;
      if (held) film.pause(); else roll();
      stop.textContent = held ? "Play the clip" : "Pause the clip";
    });
    new IntersectionObserver(function (es) { if (held) return; if (es[es.length - 1].isIntersecting) roll(); else film.pause(); }).observe(film);
  }

  /* the shooting board: the same thirty shots on both, the second with most of the climb taken out */
  var NS = "http://www.w3.org/2000/svg", SHOTS = 30, EVERY = 86;
  var side = [0, 2, -3, 1, 5, 8, 4, -2, -7, -11, -8, -3, 4, 10, 14, 11, 5, -1, -8, -13, -10, -4, 3, 9, 13, 8, 2, -5, -9, -4];
  var rise = [0, 5, 13, 23, 35, 48, 62, 75, 88, 101, 113, 125, 137, 149, 161, 172, 183, 194, 205, 216, 226, 236, 246, 256, 265, 274, 283, 292, 300, 308];
  var off = [0, 1, 3, 5, 4, 2, -1, -3, -4, -2, 1, 3, 4, 2, 0, -2, -3, -1, 2, 3, 1, -1, -3, -2, 0, 2, 3, 1, -1, 0];
  var boards = $$(".board"), trigger = $(".trigger"), shot = 0, timer = 0, tried = false;

  function make(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    parent.appendChild(e);
    return e;
  }
  function clean() {
    shot = 0;
    boards.forEach(function (b) {
      b.textContent = "";
      make("circle", { "class": "aim", cx: 150, cy: 350, r: 26 }, b);
      make("path", { "class": "aim", d: "M150 310v26M150 364v26M110 350h26M164 350h26" }, b);
      b.trace = make("polyline", { "class": "trace", points: "" }, b);
      b.path = "";
    });
  }
  function place(b, i) {
    var kj = b.getAttribute("data-kj") === "1";
    var x = 150 + side[i] * (kj ? .8 : 1.6), y = 350 - (kj ? rise[i] * .05 + off[i] * 2.2 : rise[i]);
    b.path += x.toFixed(1) + "," + y.toFixed(1) + " ";
    b.trace.setAttribute("points", b.path);
    make("circle", { "class": "hit", cx: x.toFixed(1), cy: y.toFixed(1), r: 4 }, b);
  }
  function fire() {
    if (shot >= SHOTS) { cease(); return; }
    boards.forEach(function (b) { place(b, shot); });
    shot++;
  }
  function begin() {
    if (timer) return;
    clean();
    if (calm) { while (shot < SHOTS) fire(); return; }
    trigger.classList.add("firing");
    fire();
    timer = setInterval(fire, EVERY);
  }
  function cease() { clearInterval(timer); timer = 0; trigger.classList.remove("firing"); }

  trigger.addEventListener("pointerdown", function (e) { if (e.button) return; tried = true; try { trigger.setPointerCapture(e.pointerId); } catch (x) {} begin(); });
  ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(function (n) { trigger.addEventListener(n, cease); });
  trigger.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  trigger.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tried = true; begin(); } });
  trigger.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") cease(); });
  /* A click without a pointer or a key, as a screen reader sends it: the whole magazine. */
  trigger.addEventListener("click", function (e) { if (e.detail === 0 && !timer && !shot) begin(); });
  clean();
  /* Once by itself when it comes into view, so the boards are not empty. */
  var show = new IntersectionObserver(function (es) {
    if (!es[es.length - 1].isIntersecting) return;
    show.disconnect();
    if (!tried) begin();
  }, { threshold: .6 });
  show.observe($(".boards"));

  /* inside KJ */
  var tabs = $$('[role="tab"]');
  function pick(t, focus) {
    tabs.forEach(function (o) {
      var on = o === t;
      o.setAttribute("aria-selected", String(on));
      o.tabIndex = on ? 0 : -1;
      document.getElementById(o.getAttribute("aria-controls")).classList.toggle("on", on);
    });
    if (focus) t.focus();
    var list = t.parentNode;
    if (list.scrollWidth > list.clientWidth) list.scrollLeft = t.offsetLeft - list.offsetLeft - 20;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(t); });
    t.addEventListener("keydown", function (e) {
      var to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
  pick(tabs[0]);

  /* a picture in full size */
  var box = $(".zoomed");
  if (box.showModal) {
    $$(".shot").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        var from = $("img", a), to = $("img", box);
        to.src = a.href; to.alt = from.alt;
        box.showModal();
      });
    });
    box.addEventListener("click", function (e) { if (e.target === box || e.target.closest("button")) box.close(); });
  }

  /* one clip at a time */
  var clips = $$(".reel video");
  clips.forEach(function (v) { v.addEventListener("play", function () { clips.forEach(function (o) { if (o !== v) o.pause(); }); }); });

  /* copy the Discord name */
  var toast = $(".toast"), gone = 0;
  function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(gone); gone = setTimeout(function () { toast.classList.remove("on"); }, 1800); }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-copy");
      if (!navigator.clipboard) { say("The name is " + t); return; }
      navigator.clipboard.writeText(t).then(function () { say("Copied: " + t); }, function () { say("The name is " + t); });
    });
  });
})();
