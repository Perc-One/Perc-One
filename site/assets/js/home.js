/* PERC ONE - homepage draft motion. Loaded only by the homepage. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var els = [].slice.call(document.querySelectorAll("[data-hx]"));

  /* Reveal on scroll */
  if (reduce || !("IntersectionObserver" in window)) {
    els.forEach(function (el) { el.classList.add("hx-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("hx-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
    // Safety net: anything on screen is shown even if the observer is slow
    var sweep = function () { var vh = window.innerHeight; els.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < vh * 0.95 && r.bottom > 0) el.classList.add("hx-in"); }); };
    window.addEventListener("load", function () { setTimeout(sweep, 400); });
    setTimeout(sweep, 3000);
  }

  /* Gold rail fills as you scroll through "How we build it" */
  var steps = document.querySelector(".hj-steps") || document.querySelector(".hx-steps");
  if (steps) {
    var setRail = function () {
      var r = steps.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.65 - r.top) / r.height;
      steps.style.setProperty("--p", reduce ? 1 : Math.max(0, Math.min(1, p)).toFixed(3));
    };
    var ticking = false;
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { setRail(); ticking = false; }); } }, { passive: true });
    window.addEventListener("resize", setRail);
    setRail();
  }

  /* Where we operate: hover a name to change the photo; on phones it cycles */
  var where = document.querySelector(".hv-where");
  if (where) {
    var bgs = where.querySelectorAll(".hv-dest-bg"), links = where.querySelectorAll(".hv-names a[data-i]"), cur = 0, timer;
    var show = function (i) { cur = i; bgs.forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-i") == i); }); links.forEach(function (l) { l.classList.toggle("on", l.getAttribute("data-i") == i); }); };
    links.forEach(function (l) { l.addEventListener("mouseenter", function () { clearInterval(timer); show(l.getAttribute("data-i")); }); l.addEventListener("focus", function () { clearInterval(timer); show(l.getAttribute("data-i")); }); });
    show(0);
    if (!reduce) timer = setInterval(function () { show((Number(cur) + 1) % bgs.length); }, 3800);
  }

  /* Experiences: icon buttons switch the panel; #villas etc. in the link opens that one */
  var xbtns = document.querySelectorAll(".xp-btn");
  if (xbtns.length) {
    var openXp = function (k, scroll) {
      var found = false;
      xbtns.forEach(function (b) { var on = b.getAttribute("data-xp") === k; if (on) found = true; b.classList.toggle("on", on); b.setAttribute("aria-expanded", on ? "true" : "false"); });
      if (!found) return;
      document.querySelectorAll(".xp-panel").forEach(function (p) { p.classList.toggle("on", p.id === "xp-" + k); });
      if (scroll) { var el = document.querySelector(".xp"); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: "smooth" }); }
    };
    xbtns.forEach(function (b) { b.addEventListener("click", function () { openXp(b.getAttribute("data-xp"), false); }); });
    var h = (location.hash || "").slice(1);
    var alias = { nightlife: "nightclubs", "accommodation": "villas" };
    if (h) setTimeout(function () { openXp(alias[h] || h, true); }, 300);
  }

  /* Smooth open and close for the "Why Perc One" accordion */
  document.querySelectorAll(".hx-acc").forEach(function (d) {
    var s = d.querySelector("summary"), b = d.querySelector(".hx-acc-b");
    if (!s || !b || reduce || !b.animate) return;
    s.addEventListener("click", function (e) {
      e.preventDefault();
      if (d.dataset.busy) return;
      d.dataset.busy = "1";
      if (d.open) {
        var h = b.offsetHeight;
        var a = b.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
        a.onfinish = function () { d.open = false; delete d.dataset.busy; };
      } else {
        d.open = true;
        var h2 = b.offsetHeight;
        var a2 = b.animate([{ height: "0px", opacity: 0 }, { height: h2 + "px", opacity: 1 }], { duration: 550, easing: "cubic-bezier(.22,1,.36,1)" });
        a2.onfinish = function () { delete d.dataset.busy; };
      }
    });
  });
})();
