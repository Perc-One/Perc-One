/* PERC ONE - shared behaviour: header, drawer, reveals, carousels, cookies, analytics */
(function () {
  "use strict";

  /* ---------- Always open a new page at the top ---------- */
  if (!location.hash) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    var toTop = function () {
      var html = document.documentElement, prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      if (window.self !== window.top) { try { html.scrollIntoView({ block: "start" }); } catch (e) {} }
      html.style.scrollBehavior = prev;
    };
    toTop();
    window.addEventListener("load", toTop);
    window.addEventListener("pageshow", function (e) { if (e.persisted) toTop(); });
  }

  /* ---------- Form sending ----------
     Live site: posts to the Google Apps Script URL in config.js.
     Claude preview link: if no URL is set, submissions are saved to the preview's own database. */
  window.percSend = function (data) {
    var c = window.PERC_CONFIG || {};
    if (c.APPS_SCRIPT_URL) {
      return fetch(c.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "text/plain;charset=utf-8" } }).then(function (r) { return r.json(); });
    }
    if (c.PREVIEW_MODE) {
      // Preview only: save to the preview's database when available; otherwise complete the flow without saving.
      var t = new Date();
      var ref = "P1-PREVIEW-" + String(t.getTime()).slice(-6);
      var row = JSON.parse(JSON.stringify(data)); row.reference = ref; row.receivedAt = t.toISOString();
      var save = (window.claude && window.claude.use ? window.claude.use("db") : Promise.resolve(null))
        .then(function (db) { return db ? db.doc("submissions/" + ref).set(row) : null; });
      var timeout = new Promise(function (res) { setTimeout(res, 5000); });
      return Promise.race([save, timeout]).catch(function () {}).then(function () { return { ok: true, reference: ref }; });
    }
    return Promise.reject(new Error("not connected"));
  };
  var cfg = window.PERC_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (cfg.PREVIEW_MODE) {
    var bar = document.createElement("div");
    bar.textContent = "Preview site. Forms work for testing; nothing is booked.";
    bar.setAttribute("style", "position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#c49a4c;color:#0b0b0b;font:500 12px/1.4 Inter,system-ui,sans-serif;text-align:center;padding:6px 12px;letter-spacing:.02em");
    var st = document.createElement("style"); st.textContent = ".sticky-cta,.cookie{bottom:30px!important}body{padding-bottom:30px}";
    document.head.appendChild(st);
    if (document.body) document.body.appendChild(bar); else document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(bar); });
  }

  /* ---------- Header ---------- */
  var header = document.querySelector(".header");
  var onLight = document.body.classList.contains("light-top");
  function syncHeader() {
    if (!header) return;
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle("scrolled", y > 24);
    if (onLight) header.classList.add("on-light");
  }
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  /* ---------- Mobile drawer ---------- */
  var burger = document.querySelector(".burger");
  var drawer = document.querySelector(".drawer");
  function setDrawer(open) {
    if (!drawer || !burger) return;
    drawer.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("drawer-open", open);
    if (open) {
      var first = drawer.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    }
  }
  if (burger && drawer) {
    burger.addEventListener("click", function () { setDrawer(!drawer.classList.contains("open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setDrawer(false); });
    drawer.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setDrawer(false); }); });
  }

  /* ---------- Clean address: show perc-one.com rather than perc-one.com/index.html ---------- */
  if (/\/index\.html$/.test(location.pathname) && location.protocol.indexOf("http") === 0 && window.history && history.replaceState) {
    try { history.replaceState(null, "", location.pathname.replace(/index\.html$/, "") + location.search + location.hash); } catch (e) {}
  }

  /* ---------- Current page marker ---------- */
  var path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a, .drawer nav a").forEach(function (a) {
    var href = a.getAttribute("href");
    if (href === path) a.setAttribute("aria-current", "page");
  });

  /* ---------- Scroll reveals ---------- */
  var revealEls = document.querySelectorAll(".reveal, .fade");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -5% 0px", threshold: 0 });
    revealEls.forEach(function (el) { io.observe(el); });
    // Safety: anything already on screen after load is shown regardless
    function sweep() { var vh = window.innerHeight; revealEls.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) el.classList.add("in"); }); }
    window.addEventListener("load", function () { setTimeout(sweep, 300); setTimeout(sweep, 1500); });
    window.addEventListener("pageshow", sweep);
    setTimeout(sweep, 2500);
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Gentle parallax ---------- */
  var par = document.querySelectorAll(".parallax img");
  if (par.length && !reduceMotion && window.innerWidth > 900) {
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var vh = window.innerHeight;
        par.forEach(function (img) {
          var r = img.parentElement.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
          img.style.transform = "translateY(" + (p * -24).toFixed(1) + "px) scale(1.08)";
        });
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Carousels ---------- */
  document.querySelectorAll("[data-carousel]").forEach(function (wrap) {
    var track = wrap.querySelector(".carousel");
    var prev = wrap.querySelector("[data-prev]");
    var next = wrap.querySelector("[data-next]");
    if (!track) return;
    function step() { var first = track.firstElementChild; return first ? first.getBoundingClientRect().width + 16 : 320; }
    if (prev) prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" }); });
    if (next) next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" }); });
  });

  /* ---------- Sticky CTA (mobile) ---------- */
  var sticky = document.querySelector(".sticky-cta");
  if (sticky) {
    var hero = document.querySelector(".hero, .page-hero");
    function syncSticky() {
      var y = window.scrollY || window.pageYOffset;
      var limit = hero ? hero.offsetHeight * 0.6 : 400;
      sticky.classList.toggle("show", y > limit);
    }
    window.addEventListener("scroll", syncSticky, { passive: true });
    syncSticky();
  }

  /* ---------- Contact details from config ---------- */
  var c = cfg.CONTACT || {};
  document.querySelectorAll("[data-contact]").forEach(function (el) {
    var key = el.getAttribute("data-contact");
    var val = c[key];
    var row = el.closest("[data-contact-row]") || el;
    if (!val) { row.style.display = "none"; return; }
    if (el.tagName === "A") {
      if (key === "email") el.href = "mailto:" + val;
      else if (key === "phone") el.href = "tel:" + val.replace(/[^+\d]/g, "");
      else if (key === "whatsapp") el.href = "https://wa.me/" + val.replace(/[^\d]/g, "");
      else el.href = val;
      if (!el.getAttribute("data-keep-text")) el.textContent = (key === "instagram" || key === "linkedin") ? el.textContent : val;
    } else {
      el.textContent = val;
    }
  });

  /* ---------- Year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Cookie consent ---------- */
  var KEY = "percone_consent_v1";
  function readConsent() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function writeConsent(obj) {
    obj.ts = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) { /* storage unavailable */ }
    applyConsent(obj);
    document.dispatchEvent(new CustomEvent("percone:consent", { detail: obj }));
  }
  var analyticsLoaded = false;
  function loadAnalytics() {
    if (analyticsLoaded || !cfg.GA4_ID) return;
    analyticsLoaded = true;
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.GA4_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", cfg.GA4_ID, { anonymize_ip: true });
  }
  function applyConsent(obj) { if (obj && obj.analytics) loadAnalytics(); }
  var banner = document.querySelector(".cookie");
  var consent = readConsent();
  if (consent) applyConsent(consent);
  else if (banner) banner.classList.add("show");
  if (banner) {
    var acceptAll = banner.querySelector("[data-accept]");
    var rejectAll = banner.querySelector("[data-reject]");
    if (acceptAll) acceptAll.addEventListener("click", function () { writeConsent({ essential: true, analytics: true }); banner.classList.remove("show"); });
    if (rejectAll) rejectAll.addEventListener("click", function () { writeConsent({ essential: true, analytics: false }); banner.classList.remove("show"); });
  }
  // Preferences UI (cookie policy page)
  var prefs = document.querySelector(".cookie-prefs");
  if (prefs) {
    var toggle = prefs.querySelector("[data-pref-analytics]");
    var save = prefs.querySelector("[data-pref-save]");
    var status = prefs.querySelector("[data-pref-status]");
    var cur = readConsent();
    if (toggle && cur) toggle.checked = !!cur.analytics;
    if (save) save.addEventListener("click", function () {
      writeConsent({ essential: true, analytics: !!(toggle && toggle.checked) });
      if (status) { status.textContent = "Preferences saved."; status.setAttribute("role", "status"); }
      if (banner) banner.classList.remove("show");
    });
  }
  document.querySelectorAll("[data-open-cookie-prefs]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (prefs) return; // already on the page
      e.preventDefault();
      location.href = "cookie-policy.html#preferences";
    });
  });

  /* ---------- Lightweight analytics events (privacy conscious) ---------- */
  window.percTrack = function (name, params) {
    var ok = readConsent();
    if (!ok || !ok.analytics || typeof window.gtag !== "function") return;
    var p = Object.assign({}, params || {});
    delete p.email; delete p.name; delete p.phone; delete p.company;
    window.gtag("event", name, p);
  };
  document.querySelectorAll("[data-track]").forEach(function (el) {
    el.addEventListener("click", function () { window.percTrack(el.getAttribute("data-track"), { location: path }); });
  });

  /* ---------- Toast ---------- */
  window.percToast = function (msg) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3200);
  };

  /* ---------- Callback modal ---------- */
  var modal = document.getElementById("callback-modal");
  if (modal) {
    var cbForm = document.getElementById("callback-form");
    var cbDone = document.getElementById("callback-done");
    var lastFocus = null;
    function openModal() {
      lastFocus = document.activeElement;
      modal.hidden = false; document.body.classList.add("modal-open");
      var first = modal.querySelector("input[name=name]"); if (first) setTimeout(function () { first.focus(); }, 50);
      window.percTrack("callback_open");
    }
    function closeModal() {
      modal.hidden = true; document.body.classList.remove("modal-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.querySelectorAll("[data-callback]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); openModal(); }); });
    modal.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", closeModal); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });
    if (location.hash === "#callback") openModal();
    cbForm.addEventListener("input", function (e) { var f = e.target.closest(".field"); if (f) f.classList.remove("invalid"); });
    (function () {
      var d = cbForm.querySelector("[name=meetDate]"); if (d) { var n = new Date(); d.min = n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); }
      var z = cbForm.querySelector("[data-cb-tz]"); try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (z && tz) z.textContent = " (" + tz.replace(/_/g, " ") + ")"; } catch (x) {}
    })();
    cbForm.addEventListener("change", function (e) { var f = e.target.closest(".field"); if (f) f.classList.remove("invalid"); });
    cbForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var checks = { name: function (v) { return v.length > 1; }, phone: function (v) { return v.replace(/[^\d]/g, "").length >= 7; }, email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); },
        meetDate: function (v) { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; var p = v.split("-"); return new Date(+p[0], p[1] - 1, +p[2]) >= today; },
        meetTime: function (v) { return /^\d{2}:\d{2}$/.test(v); } };
      Object.keys(checks).forEach(function (k) { var inp = cbForm.querySelector("[name=" + k + "]"); var bad = !checks[k](inp.value.trim()); inp.closest(".field").classList.toggle("invalid", bad); if (bad) ok = false; });
      var priv = cbForm.querySelector("[name=privacy]"); var perr = cbForm.querySelector("[data-cb-err]");
      perr.classList.toggle("show", !priv.checked); if (!priv.checked) ok = false;
      if (!ok) return;
      if (cbForm.querySelector("[name=website]").value) { closeModal(); return; }
      var err = document.getElementById("cb-submit-error"); err.classList.remove("show");
      var btn = cbForm.querySelector("button[type=submit]"); btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending';
      var data = {}; new FormData(cbForm).forEach(function (v, k) { data[k] = v; });
      data.type = "callback"; data.page = location.href; data.referrer = document.referrer;
      // Requested Google Meet slot, in the visitor's own time zone, plus the exact moment in UTC for the calendar invite
      var dp = data.meetDate.split("-"), tp = data.meetTime.split(":");
      var slot = new Date(+dp[0], dp[1] - 1, +dp[2], +tp[0], +tp[1]);
      var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (x) {}
      data.meetUtc = slot.toISOString();
      data.timezone = tz;
      data.callFormat = "Google Meet";
      data.bestTime = slot.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + ", " + data.meetTime + (tz ? " (" + tz + ")" : "");
      data.notes = ["Consultation: Google Meet", "Requested: " + data.bestTime, data.interest ? "Looking for: " + data.interest : "", data.notes || ""].filter(Boolean).join("\n");
      window.percSend(data)
        .then(function (res) {
          if (!res || !res.ok) throw new Error((res && res.error) || "failed");
          cbForm.hidden = true; cbDone.hidden = false;
          document.getElementById("cb-ref").textContent = res.reference || "";
          document.getElementById("cb-when").textContent = data.bestTime;
          cbDone.focus();
          window.percTrack("callback_submit");
        })
        .catch(function () { btn.disabled = false; btn.innerHTML = "Request consultation"; err.textContent = "Something went wrong. Please try again or email us."; err.classList.add("show"); });
    });
  }

  /* ---------- Contact form ---------- */
  var cform = document.querySelector("#contact-form");
  if (cform) {
    cform.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = cform.querySelector("button[type=submit]");
      var fields = ["name", "email", "message"];
      var ok = true;
      fields.forEach(function (f) {
        var inp = cform.querySelector("[name=" + f + "]");
        var wrap = inp.closest(".field");
        var bad = !inp.value.trim() || (f === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value));
        wrap.classList.toggle("invalid", bad);
        if (bad) ok = false;
      });
      if (!ok) return;
      if (cform.querySelector("[name=website]").value) { cform.hidden = true; return; } // honeypot
      btn.disabled = true; btn.textContent = "Sending";
      var data = {};
      new FormData(cform).forEach(function (v, k) { data[k] = v; });
      data.type = "contact"; data.page = location.href;
      window.percSend(data)
        .then(function (res) {
          if (!res || !res.ok) throw new Error(res && res.error || "Failed");
          cform.hidden = true;
          var done = document.querySelector("#contact-done");
          if (done) { done.hidden = false; done.focus(); }
          window.percTrack("contact_submit");
        })
        .catch(function () { btn.disabled = false; btn.textContent = "Send message"; window.percToast("Something went wrong. Please email us directly."); });
    });
  }
})();
