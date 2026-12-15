/* PERC ONE - corporate enquiry flow */
(function () {
  "use strict";
  var cfg = window.PERC_CONFIG || {};
  var form = document.getElementById("enquiry-form");
  if (!form) return;

  var STORE = "percone_enquiry_v1";
  var steps = Array.prototype.slice.call(form.querySelectorAll(".estep"));
  var TOTAL = steps.length;
  var NAMES = ["Stay", "Details", "Trip", "Feel", "Curate", "Flights", "Review"];
  var current = 1;
  var btnNext = document.getElementById("btn-next");
  var btnBack = document.getElementById("btn-back");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var LABELS = {
    location: { "san-antonio": "San Antonio", "santa-eularia": "Santa Eulària", "playa-den-bossa": "Playa d'en Bossa", "san-jordi": "San Jordi", "open": "Open to Recommendations" },
    collection: { relaxed: "Relaxed and restorative", balanced: "A balance of both", energetic: "Full and high-energy", recommend: "Recommend the best fit" },
    accommodationType: { villa: "Private villa", hotel: "Five-star hotel", open: "Open to recommendations" },
    flightMode: { commercial: "Commercial airline", private: "Private jet or charter", mix: "A mix of private and commercial", recommend: "Recommend the best fit", own: "Client arranges own flights" },
    experiences: { villas: "Villa as the centre of the trip", chefs: "Private chefs", restaurants: "Restaurants and fine dining", "beach-clubs": "Beach clubs", nightlife: "VIP nightlife", yachts: "Yacht and boat days", transport: "Private transport", team: "Team-building activities", wellness: "Wellness and relaxation", retreats: "Executive meetings and retreat space" }
  };
  var SIDE_IMG = { 1: "assets/img/enquiry-side.jpg", 2: "assets/img/villa-interior.jpg", 3: "assets/img/sunset.jpg", 4: "assets/img/villa-estate.jpg", 5: "assets/img/dining.jpg", 6: "assets/img/yacht.jpg", 7: "assets/img/hero-villa.jpg" };

  /* ---------- Token for duplicate protection ---------- */
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16); });
  }

  /* ---------- Departures (repeatable rows) ---------- */
  var depWrap = document.getElementById("departures");
  var depAdd = document.getElementById("add-departure");
  var depSeq = 0;
  function depRow(airport, pax) {
    var row = document.createElement("div");
    row.className = "form-grid dep-row";
    row.style.marginBottom = "12px";
    var id = "dep" + (++depSeq);
    row.innerHTML =
      '<div class="field"><label for="' + id + 'a">Departure airport or city</label><input id="' + id + 'a" type="text" data-dep="airport" placeholder="e.g. London Heathrow (LHR)" autocomplete="off"></div>' +
      '<div class="field" style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end"><div class="field"><label for="' + id + 'p">Guests from here</label><input id="' + id + 'p" type="number" min="1" data-dep="pax" placeholder="e.g. 12"></div><button type="button" class="link dep-remove" style="margin-bottom:14px" aria-label="Remove this departure airport">Remove</button></div>';
    row.querySelector("[data-dep=airport]").value = airport || "";
    row.querySelector("[data-dep=pax]").value = pax || "";
    row.querySelector(".dep-remove").addEventListener("click", function () { if (depWrap.children.length > 1) { row.remove(); save(); } else { row.querySelectorAll("input").forEach(function (i) { i.value = ""; }); save(); } });
    depWrap.appendChild(row);
    return row;
  }
  function getDepartures() {
    return Array.prototype.map.call(depWrap.querySelectorAll(".dep-row"), function (r) {
      return { airport: r.querySelector("[data-dep=airport]").value.trim(), passengers: r.querySelector("[data-dep=pax]").value.trim() };
    }).filter(function (d) { return d.airport || d.passengers; });
  }
  if (depAdd) depAdd.addEventListener("click", function () { var r = depRow(); r.querySelector("input").focus(); });

  /* ---------- State ---------- */
  function collect() {
    var data = {};
    var fd = new FormData(form);
    var multi = {};
    form.querySelectorAll("input[type=checkbox][name]").forEach(function (cb) { if (cb.value !== "yes") multi[cb.name] = true; });
    fd.forEach(function (v, k) {
      if (multi[k]) { (data[k] = data[k] || []).push(v); }
      else data[k] = typeof v === "string" ? v.trim() : v;
    });
    Object.keys(multi).forEach(function (k) { if (!data[k]) data[k] = []; });
    data.departures = getDepartures();
    return data;
  }
  function save() {
    try {
      var d = collect(); d._step = current; d._token = token;
      localStorage.setItem(STORE, JSON.stringify(d));
    } catch (e) { /* ignore */ }
  }
  function restore() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { d = null; }
    if (!d) return null;
    Object.keys(d).forEach(function (k) {
      if (k === "departures" || k.charAt(0) === "_") return;
      var v = d[k];
      var els = form.querySelectorAll("[name=" + CSS.escape(k) + "]");
      els.forEach(function (el) {
        if (el.type === "checkbox") el.checked = Array.isArray(v) ? v.indexOf(el.value) > -1 : v === el.value;
        else if (el.type === "radio") el.checked = el.value === v;
        else el.value = v;
      });
    });
    if (Array.isArray(d.departures) && d.departures.length) d.departures.forEach(function (x) { depRow(x.airport, x.passengers); });
    return d;
  }
  var token;
  var saved = restore();
  token = (saved && saved._token) || uuid();
  if (!depWrap.children.length) depRow();

  /* ---------- URL prefill (from site CTAs) ---------- */
  var qs = new URLSearchParams(location.search);
  function setRadio(name, val) { var el = form.querySelector("[name=" + name + "][value=\"" + val + "\"]"); if (el) el.checked = true; }
  if (qs.get("location")) setRadio("location", qs.get("location"));
  if (qs.get("collection")) setRadio("collection", qs.get("collection"));
  if (qs.get("include")) { var inc = form.querySelector("[name=experiences][value=\"" + qs.get("include") + "\"]"); if (inc) inc.checked = true; }
  var arr = form.querySelector("[name=arrivalAirport]");
  if (arr && !arr.value) arr.value = (cfg.ENQUIRY && cfg.ENQUIRY.arrivalAirport) || "Ibiza (IBZ)";
  if (cfg.ENQUIRY && cfg.ENQUIRY.allowPrivateJet === false) {
    ["private", "mix"].forEach(function (v) { var el = form.querySelector("[name=flightMode][value=" + v + "]"); if (el) el.closest(".choice").style.display = "none"; });
  }

  /* ---------- Conditional logic ---------- */
  function val(name) {
    var el = form.querySelector("[name=" + name + "]");
    if (!el) return "";
    if (el.type === "radio" || el.type === "checkbox") { var c = form.querySelector("[name=" + name + "]:checked"); return c ? c.value : ""; }
    return el.value;
  }
  function vals(name) { return Array.prototype.map.call(form.querySelectorAll("[name=" + name + "]:checked"), function (e) { return e.value; }); }
  function hasSensitive() {
    return ["vegetarianCount", "veganCount", "allergies", "otherDietary", "accessibilityNeeds", "dietaryNotes", "villaAccessibility", "vipAccessibility", "specialAssistance"].some(function (n) { var el = form.querySelector("[name=" + n + "]"); return el && el.value.trim(); });
  }
  function isVip() {
    return vals("nightlifeArrangements").some(function (v) { return /VIP table|Combination of tables/.test(v); });
  }
  function flightsWanted() { var m = val("flightMode"); return m && m !== "own"; }
  function applyConditions() {
    form.querySelectorAll(".cond").forEach(function (el) {
      var rule = el.getAttribute("data-cond");
      var show = false;
      if (rule === "vip") show = isVip();
      else if (rule === "hasSensitive") show = hasSensitive();
      else if (rule === "flightsWanted") show = flightsWanted();
      else if (rule.indexOf(":") > -1) {
        var parts = rule.split(":"); var name = parts[0]; var wanted = parts[1].split(",");
        var cur = vals(name); if (!cur.length) cur = [val(name)];
        show = cur.some(function (c) { return wanted.indexOf(c) > -1; });
      }
      el.classList.toggle("show", show);
    });
  }
  form.addEventListener("change", function () { applyConditions(); save(); });
  form.addEventListener("input", function (e) { if (e.target.closest(".field")) e.target.closest(".field").classList.remove("invalid"); applyConditions(); save(); });
  applyConditions();

  /* ---------- Validation ---------- */
  function showErr(key, on) { var p = form.querySelector("[data-err=" + key + "]"); if (p) p.classList.toggle("show", on); }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function validate(step) {
    var ok = true;
    var first = null;
    function fail(el, key) { ok = false; if (!first) first = el; if (key) showErr(key, true); }
    if (step === 1) { showErr("location", false); if (!val("location")) fail(form.querySelector("[name=location]"), "location"); }
    if (step === 2) {
      [["companyName", null], ["contactName", null], ["email", emailOk]].forEach(function (f) {
        var el = form.querySelector("[name=" + f[0] + "]"); var wrap = el.closest(".field");
        var bad = !el.value.trim() || (f[1] && !f[1](el.value.trim()));
        wrap.classList.toggle("invalid", bad); if (bad) fail(el);
      });
    }
    if (step === 3) {
      showErr("groupSize", false); showErr("occasion", false);
      if (!val("groupSize")) fail(form.querySelector("[name=groupSize]"), "groupSize");
      if (!val("occasion")) fail(form.querySelector("[name=occasion]"), "occasion");
      var df = form.querySelector("[name=dateFrom]"), dt = form.querySelector("[name=dateTo]");
      if (df.value && dt.value && dt.value < df.value) { dt.closest(".field").classList.add("invalid"); dt.closest(".field").querySelector(".err").textContent = "Departure date must be after arrival date."; fail(dt); }
    }
    if (step === 4) { showErr("collection", false); if (!val("collection")) fail(form.querySelector("[name=collection]"), "collection"); }
    if (step === 5) {
      showErr("sensitiveConsent", false);
      if (hasSensitive() && !form.querySelector("[name=sensitiveConsent]").checked) fail(form.querySelector("[name=sensitiveConsent]"), "sensitiveConsent");
    }
    if (step === 6) {
      showErr("flightMode", false);
      if (!val("flightMode")) fail(form.querySelector("[name=flightMode]"), "flightMode");
      var od = form.querySelector("[name=outboundDate]"), rd = form.querySelector("[name=returnDate]");
      if (od.value && rd.value && rd.value < od.value) { rd.closest(".field").classList.add("invalid"); rd.closest(".field").querySelector(".err").textContent = "Return date must be after the outbound date."; fail(rd); }
    }
    if (step === 7) { showErr("privacyAck", false); if (!form.querySelector("[name=privacyAck]").checked) fail(form.querySelector("[name=privacyAck]"), "privacyAck"); }
    if (first) { var target = first.closest(".block") || first; target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" }); setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) {} }, 300); }
    return ok;
  }

  /* ---------- Navigation ---------- */
  function go(n, pushFocus) {
    current = Math.max(1, Math.min(TOTAL, n));
    steps.forEach(function (s) { s.classList.toggle("active", +s.getAttribute("data-step") === current); });
    document.getElementById("prog-label").textContent = "Step " + current + " of " + TOTAL;
    document.getElementById("prog-name").textContent = NAMES[current - 1];
    document.getElementById("prog-bar").style.width = (current / TOTAL * 100) + "%";
    document.querySelectorAll(".side-list li").forEach(function (li) { var i = +li.getAttribute("data-side"); li.classList.toggle("done", i < current); li.classList.toggle("current", i === current); });
    var side = document.getElementById("side-img"); if (side && SIDE_IMG[current]) { side.style.opacity = 0; setTimeout(function () { side.src = SIDE_IMG[current]; side.style.opacity = ""; }, 250); }
    btnBack.style.visibility = current === 1 ? "hidden" : "visible";
    btnNext.innerHTML = current === TOTAL ? 'Submit enquiry <svg class="arrow" viewBox="0 0 18 10" fill="none" aria-hidden="true"><path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" stroke-width="1.2"/></svg>' : 'Continue <svg class="arrow" viewBox="0 0 18 10" fill="none" aria-hidden="true"><path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" stroke-width="1.2"/></svg>';
    if (current === TOTAL) renderReview();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    var h = steps[current - 1].querySelector("h2"); if (h && pushFocus) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    save();
    if (window.percTrack) window.percTrack("enquiry_step", { step: current, name: NAMES[current - 1] });
  }
  btnNext.addEventListener("click", function () {
    if (!validate(current)) return;
    if (current === TOTAL) { submit(); return; }
    go(current + 1, true);
  });
  btnBack.addEventListener("click", function () { go(current - 1, true); });
  form.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && e.target.type !== "submit") { e.preventDefault(); btnNext.click(); } });
  document.querySelectorAll(".side-list li").forEach(function (li) { li.style.cursor = "pointer"; li.addEventListener("click", function () { var i = +li.getAttribute("data-side"); if (i < current) go(i, true); }); });

  /* ---------- Review ---------- */
  function lab(name, v) { return (LABELS[name] && LABELS[name][v]) || v; }
  function renderReview() {
    var d = collect();
    var box = document.getElementById("review");
    function fmtList(name) { return (d[name] || []).map(function (x) { return lab(name, x); }).join(", "); }
    function row(k, v, step) { if (!v) return ""; return '<div class="rv"><span class="k">' + k + '</span><span class="v">' + esc(v) + '</span><button type="button" class="e" data-goto="' + step + '">Edit</button></div>'; }
    var villa = [lab("location", d.location), lab("accommodationType", d.accommodationType), d.villaStandard, fmtList("villaFeatures"), d.bedrooms, d.villaAccessibility ? "Accessibility: " + d.villaAccessibility : "", d.villaOther].filter(Boolean).join("\n");
    var company = [d.companyName, d.contactName + (d.jobTitle ? ", " + d.jobTitle : ""), d.email, d.phone, d.country, d.contactMethod ? "Contact by " + d.contactMethod.toLowerCase() : ""].filter(Boolean).join("\n");
    var trip = [d.groupSize + (d.exactGuests ? " (approx. " + d.exactGuests + ")" : ""), d.occasion + (d.occasionOther ? ": " + d.occasionOther : ""), (d.dateFrom || d.dateTo) ? [d.dateFrom, d.dateTo].filter(Boolean).join(" to ") : "", d.dateFlexibility, d.duration, d.budget ? "Budget: " + d.budget : "", d.timingNotes].filter(Boolean).join("\n");
    var dining = [fmtList("cuisines") + (d.cuisineOther ? " (" + d.cuisineOther + ")" : ""), fmtList("diningAtmosphere"), [d.diningCount && "Restaurants: " + d.diningCount, d.lunchDinner, d.signatureDining === "Yes" ? "Signature dinner" : "", d.privateDining === "Preferred" ? "Private dining preferred" : "", d.diningTimes, d.dineTogether && "Dine together: " + d.dineTogether, d.multipleTables && "Multiple tables: " + d.multipleTables, d.menuStyle].filter(Boolean).join(" · ")].filter(function (x) { return x && x.replace(/[ ,·]/g, ""); }).join("\n");
    var dietary = [d.vegetarianCount && d.vegetarianCount + " vegetarian", d.veganCount && d.veganCount + " vegan", d.allergies, d.otherDietary, d.accessibilityNeeds, d.dietaryNotes].filter(Boolean).join("\n");
    var night = [fmtList("music") + (d.musicOther ? " (" + d.musicOther + ")" : ""), fmtList("nightlifeAtmosphere"), fmtList("nightlifeArrangements")].filter(function (x) { return x && x.replace(/[ ,()]/g, ""); }).join("\n");
    var vip = isVip() ? [fmtList("vipFeel"), fmtList("vipPriorities"), d.vipNights, d.vipArtists, d.vipTogether && "Together: " + d.vipTogether, d.vipMultipleTables && "Multiple tables: " + d.vipMultipleTables, d.vipLocationFlex, d.vipOccasion, d.vipAccessibility].filter(Boolean).join("\n") : "";
    var deps = (d.departures || []).map(function (x) { return x.airport + (x.passengers ? " (" + x.passengers + ")" : ""); }).join(", ");
    var flights = [lab("flightMode", d.flightMode)].concat(flightsWanted() ? [d.departureRegion, deps, d.arrivalAirport && "Arrive " + d.arrivalAirport, d.passengersTotal && d.passengersTotal + " passengers", (d.outboundDate || d.returnDate) ? ["Out " + (d.outboundDate || "?") + (d.outboundTime && d.outboundTime !== "No preference" ? " (" + d.outboundTime.toLowerCase() + ")" : ""), "Return " + (d.returnDate || "?") + (d.returnTime && d.returnTime !== "No preference" ? " (" + d.returnTime.toLowerCase() + ")" : "")].join(", ") : "", d.cabin, d.aircraftPref, d.baggage, d.travelTogether, d.airlinePref, d.privateCatering, d.specialAssistance && "Assistance: " + d.specialAssistance, d.nationalities && "Nationalities: " + d.nationalities, d.flightNotes] : []).filter(Boolean).join("\n");
    box.innerHTML = row("Stay", villa, 1) + row("Details", company, 2) + row("Trip", trip, 3) + row("Feel", lab("collection", d.collection), 4) + row("Experiences", fmtList("experiences"), 5) + row("Dining", dining, 5) + row("Dietary and access", dietary, 5) + row("Music and nightlife", night, 5) + row("VIP tables", vip, 5) + row("Flights", flights, 6);
    box.querySelectorAll("[data-goto]").forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-goto"), true); }); });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Submit ---------- */
  var submitting = false;
  function flags(d) {
    var f = [];
    if (d.groupSize === "100+ guests" || (+d.exactGuests > 100)) f.push("Large group: manual review");
    if (d.groupSize === "10 to 15 guests" && +d.exactGuests && +d.exactGuests < 10) f.push("Group under 10: manual review");
    if (d.duration && !/^4 nights/.test(d.duration)) f.push("Non-standard duration: quotation review");
    if (d.flightMode === "private" || d.flightMode === "mix") f.push("Private aviation requested");
    if (d.flightMode === "own") f.push("Flights excluded from package");
    if (isVip()) f.push("VIP tables requested: verify venue terms");
    if (d.flightMode && d.flightMode !== "own" && (d.departures || []).length > 1) f.push("Multiple departure airports");
    if (hasSensitive()) f.push("Contains dietary/accessibility data: handle with care");
    if (d.accommodationType) f.push("Accommodation: " + lab("accommodationType", d.accommodationType));
    if (d.budget) f.push("Budget given: " + d.budget);
    if (d.occasion === "Private Trip") f.push("Private client");
    return f;
  }
  function submit() {
    if (submitting) return;
    var err = document.getElementById("submit-error"); err.classList.remove("show");
    if (form.querySelector("[name=hp_url]").value) { form.hidden = true; return; } // bot
    var d = collect();
    d.clientToken = token;
    d.flags = flags(d);
    d.vipRequested = isVip();
    d.source = { page: location.href, referrer: document.referrer, userAgent: navigator.userAgent, submittedAt: new Date().toISOString() };
    d.type = "enquiry";
    delete d.hp_url;
    submitting = true;
    btnNext.disabled = true; btnNext.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending';
    btnNext.setAttribute("aria-busy", "true");
    window.percSend(d)
      .then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || "Submission failed");
        try { localStorage.removeItem(STORE); } catch (e) {}
        form.hidden = true;
        document.querySelector(".progress").hidden = true;
        var s = document.getElementById("success");
        document.getElementById("success-ref").textContent = res.reference || "";
        s.hidden = false; s.focus();
        window.scrollTo({ top: 0, behavior: "auto" });
        if (window.percTrack) window.percTrack("enquiry_submit", { collection: d.collection, location: d.location, group_size: d.groupSize, flight_mode: d.flightMode });
      })
      .catch(function (e) {
        submitting = false;
        btnNext.disabled = false; btnNext.removeAttribute("aria-busy");
        btnNext.innerHTML = 'Submit enquiry <svg class="arrow" viewBox="0 0 18 10" fill="none" aria-hidden="true"><path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" stroke-width="1.2"/></svg>';
        err.textContent = "Something went wrong sending your enquiry. Please try again, or email us directly."; err.classList.add("show");
        try { console.error("[percone] enquiry error", e); } catch (x) {}
      });
  }

  /* ---------- Resume ---------- */
  if (saved && saved._step && saved._step > 1 && saved._step <= TOTAL) {
    go(Math.min(saved._step, TOTAL), false);
    if (window.percToast) window.percToast("Welcome back. We saved your progress.");
  } else {
    go(1, false);
  }
  if (window.percTrack) window.percTrack("enquiry_start");

  /* Abandonment signal (privacy-safe: step number only) */
  window.addEventListener("pagehide", function () {
    if (!form.hidden && window.percTrack) window.percTrack("enquiry_abandon", { step: current });
  });
})();
