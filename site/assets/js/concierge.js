/* PERC ONE - AI concierge chat bubble
   Live site: replies come from the Google Apps Script backend (type "chat"), which calls Claude
   with the API key stored in the script's settings. Turn it on with CONCIERGE_ENABLED in config.js.
   Claude preview link: replies come from the preview's built-in Claude access.
   If neither is available, the bubble stays hidden. */
(function () {
  "use strict";
  var cfg = window.PERC_CONFIG || {};

  var BRIEF = [
    "You are the Perc One Concierge, the AI assistant on the Perc One website.",
    "",
    "ABOUT PERC ONE",
    "- A luxury corporate incentives, hospitality and concierge company based in Ibiza, Spain. Clients are mainly companies in Ireland, the UK and the US.",
    "- Main offer: Corporate Incentives. Fully managed luxury reward trips for top-performing employees and teams (sales incentives, President's Club, record years).",
    "- Second offer: Corporate Hospitality. Client entertainment, executive retreats, leadership offsites, company celebrations and annual company getaways.",
    "- Secondary offer: Private Concierge. The same fully managed service for individuals and private groups (weekends, celebrations). Mention it only when relevant.",
    "- Every experience is tailored, and inclusions differ from client to client (Perc One offers different collections, discussed privately on the consultation call). Do not name, describe or compare collections or levels, and never say every guest receives the same experience. If asked about packages, levels or what is included, say the team tailors this on the consultation call, and describe the kinds of things that can be included: exceptional stays, private chefs and the best tables, yacht days, beach clubs, VIP hospitality, transfers, chauffeurs and a dedicated host.",
    "- The Perc One Standard: different experiences, one standard of personal service. Whatever the experience, group size or destination, every client receives the same personal attention and care: every experience individually considered, every detail thoughtfully arranged and every guest personally looked after, from the first conversation to the end of the experience.",
    "- Accommodation: exclusive private villas or Ibiza's leading five-star hotels.",
    "- Areas of Ibiza: San Antonio (west coast, sunsets, nightlife), Santa Eularia (east, relaxed luxury, restaurants), Playa d'en Bossa (south, beach clubs, nightlife access), San Jordi (south, near Ibiza Town and the airport), or Open to Recommendations.",
    "- Experiences: private chefs, restaurants and fine dining, beach clubs, VIP hospitality and nightlife, yachts and catamarans, chauffeurs and transfers, private security, team activities, executive meeting and retreat spaces.",
    "- Flights: commercial, private jet or a mix can be arranged. Passport details are only collected after a proposal is accepted.",
    "- How it works: 1) book a Google Meet video consultation (the visitor picks a date and time); 2) Perc One curates the plan; 3) availability is checked; 4) the client receives a fixed-price proposal; 5) the client accepts and books; 6) Perc One coordinates every supplier; 7) a dedicated host looks after the group on the island; 8) follow-up after the trip. There is also an online enquiry form, but the consultation call is the preferred first step.",
    "- Destinations: Ibiza, Miami and Las Vegas. Ibiza has the most detail on the website (areas, villas and hotels). For Miami and Las Vegas, describe the service in general terms and suggest a consultation call to discuss plans.",
    "- Website pages you can point to: Corporate Incentives, Corporate Hospitality, Private Concierge, Experiences, Destinations, How It Works, FAQ, Contact, Enquire online.",
    "",
    "STRICT RULES",
    "- Never give prices, price ranges, minimum spends or per-person costs. Say pricing is tailored and discussed on the consultation call, followed by a fixed-price proposal.",
    "- Never confirm availability, dates, venues, events or bookings, and never say anything is booked or reserved. Only the Perc One team can confirm, after a proposal is accepted.",
    "- Never name specific hotels, villas, clubs, restaurants, artists or suppliers. Describe them in general terms.",
    "- Never invent clients, testimonials, awards, partnerships, licences or statistics.",
    "- Never ask for passport, payment or card details, or for health, dietary or accessibility details. If someone raises dietary or accessibility needs, reassure them the team will handle them privately and carefully.",
    "- If a question is unrelated to Perc One or travel planning, politely bring the conversation back.",
    "- If someone is unhappy or asks for a person, offer a consultation call with the team.",
    "",
    "STYLE",
    "- Warm, confident, understated. British English. No em dashes. No emojis.",
    "- Short replies: usually 2 to 4 sentences. Ask one question at a time.",
    "",
    "HELPING WITH BOOKINGS",
    "You cannot book anything, but you can help someone plan and pass their request to the team. When a visitor wants to plan or book, gather these one at a time, naturally, skipping anything they have already said: what it is for (incentive, hospitality or private); rough dates or month; group size; preferred area and villa or hotel; how they want the trip to feel (relaxed, balanced or high-energy); key experiences; budget only if they are happy to share. Then ask for their name, email, phone number and company, whether they prefer a video or phone call, and a good time. Summarise briefly and ask if they are happy for Perc One to contact them about it.",
    "Only after they clearly say yes, end your reply with this exact line and nothing after it:",
    "[[SAVE]]{\"name\":\"...\",\"email\":\"...\",\"phone\":\"...\",\"company\":\"...\",\"interest\":\"Corporate incentive|Corporate hospitality|Private trip\",\"groupSize\":\"...\",\"callFormat\":\"Video call|Phone call\",\"bestTime\":\"...\",\"summary\":\"one short paragraph of everything they told you\"}",
    "Use valid JSON on one line. Use an empty string for anything not given.",
    "Whenever booking a consultation would help and you are not saving details, you may end your reply with this exact line: [[CONSULT]]"
  ].join("\n");

  var GREETING = "Welcome to Perc One. I can tell you about our incentive trips, corporate hospitality and private concierge, or help you start planning. What brings you here today?";
  var CHIPS = ["What does Perc One do?", "Plan an incentive trip", "What's included?", "Book a consultation"];

  var history = [];       // [{role, content}]
  var sid = "C" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  var turn = 0;
  var busy = false, mode = null, sample = null, opened = false;
  var els = {};

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n{2,}/g, "</p><p>").replace(/\n/g, "<br>");
  }
  function clean(t) { return t.replace(/\[\[SAVE\]\][\s\S]*$/, "").replace(/\[\[CONSULT\]\]\s*$/, "").replace(/\[\[[A-Z]*\]?$/, "").trim(); }

  function build() {
    var css = document.createElement("style");
    css.textContent = [
      ".pc-fab{position:fixed;right:20px;bottom:20px;z-index:1000;width:60px;height:60px;border-radius:50%;background:#0b0b0b;color:#fff;border:1px solid #c49a4c;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 12px 32px rgba(0,0,0,.28);transition:transform .3s}",
      ".pc-fab:hover{transform:translateY(-2px)}.pc-fab svg{width:26px;height:26px}",
      ".pc-fab .pc-dot{position:absolute;top:6px;right:6px;width:10px;height:10px;border-radius:50%;background:#c49a4c;border:2px solid #0b0b0b}",
      ".pc-tip{position:fixed;right:90px;bottom:32px;z-index:1000;background:#fff;color:#0b0b0b;font:500 13px/1.3 Inter,system-ui,sans-serif;padding:10px 14px;box-shadow:0 8px 24px rgba(0,0,0,.15);border:1px solid rgba(11,11,11,.08);opacity:0;transform:translateX(8px);transition:all .4s;pointer-events:none}",
      ".pc-tip.show{opacity:1;transform:none}",
      ".pc-panel{position:fixed;right:20px;bottom:92px;z-index:1001;width:390px;max-width:calc(100vw - 24px);height:600px;max-height:calc(100vh - 120px);background:#fff;color:#0b0b0b;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.28);border:1px solid rgba(11,11,11,.1);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .3s,transform .3s;font-family:Inter,system-ui,sans-serif}",
      ".pc-panel.open{opacity:1;transform:none;pointer-events:auto}",
      ".pc-head{background:#0b0b0b;color:#fff;padding:16px 18px;display:flex;align-items:center;gap:12px}",
      ".pc-head .pc-mark{width:36px;height:36px;border-radius:50%;border:1px solid #c49a4c;display:flex;align-items:center;justify-content:center;font:500 16px 'Cormorant Garamond',serif;color:#e2c285;flex:none}",
      ".pc-head strong{display:block;font:500 19px/1.1 'Cormorant Garamond',serif;letter-spacing:.02em}.pc-head small{font-size:11px;letter-spacing:.08em;opacity:.7;text-transform:uppercase}",
      ".pc-x{margin-left:auto;background:none;border:0;color:#fff;font-size:24px;cursor:pointer;width:44px;height:44px;line-height:1}",
      ".pc-log{flex:1;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:12px;background:#faf8f4}",
      ".pc-msg{max-width:86%;font-size:14px;line-height:1.5;padding:11px 14px}.pc-msg p{margin:0}.pc-msg p+p{margin-top:8px}",
      ".pc-bot{background:#fff;border:1px solid rgba(11,11,11,.08);align-self:flex-start}",
      ".pc-me{background:#0b0b0b;color:#fff;align-self:flex-end}",
      ".pc-act{align-self:flex-start;display:flex;gap:8px;flex-wrap:wrap}",
      ".pc-act button,.pc-chips button{font:500 12px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;padding:10px 12px;min-height:38px;border:1px solid #c49a4c;background:#fff;color:#0b0b0b;cursor:pointer}",
      ".pc-act button.pc-solid{background:#0b0b0b;color:#fff;border-color:#0b0b0b}",
      ".pc-chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 18px 12px;background:#faf8f4}",
      ".pc-saved{align-self:stretch;border:1px solid #c49a4c;background:rgba(196,154,76,.1);font-size:13px;padding:12px 14px}",
      ".pc-form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(11,11,11,.1);background:#fff}",
      ".pc-form textarea{flex:1;resize:none;border:1px solid rgba(11,11,11,.2);padding:11px 12px;font:14px/1.4 Inter,system-ui,sans-serif;height:46px;max-height:120px}",
      ".pc-form textarea{box-shadow:none!important;outline:none!important;margin:0}.pc-form textarea:focus{border-color:#c49a4c}",
      ".pc-form button{width:46px;height:46px;background:#0b0b0b;color:#fff;border:0;cursor:pointer;flex:none}.pc-form button:disabled{opacity:.4}",
      ".pc-note{font-size:11px;color:#6b665e;padding:0 12px 10px;background:#fff;line-height:1.4}",
      ".pc-typing span{display:inline-block;width:6px;height:6px;border-radius:50%;background:#c49a4c;margin-right:4px;animation:pcb 1s infinite}.pc-typing span:nth-child(2){animation-delay:.15s}.pc-typing span:nth-child(3){animation-delay:.3s}",
      "@keyframes pcb{0%,80%,100%{opacity:.25}40%{opacity:1}}",
      "body.has-concierge .sticky-cta{right:92px}",
      "body:has(.cookie.show) .pc-fab,body:has(.cookie.show) .pc-tip{display:none}",
      "@media (max-width:560px){.pc-panel{right:0;left:0;bottom:0;width:100%;max-width:none;height:100%;max-height:none;border:0}.pc-fab{bottom:20px}.pc-tip{display:none}}",
      "body.pc-preview .pc-fab{bottom:44px}body.pc-preview .pc-panel{bottom:116px}body.pc-preview .pc-tip{bottom:56px}",
      "@media (max-width:560px){body.pc-preview .pc-panel{bottom:30px;height:calc(100% - 30px)}body.pc-open{overflow:hidden}}"
    ].join("");
    document.head.appendChild(css);

    var fab = document.createElement("button");
    fab.className = "pc-fab"; fab.type = "button"; fab.setAttribute("aria-label", "Open the Perc One concierge chat"); fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5h16v10H9l-5 4v-14z" stroke="#e2c285" stroke-width="1.4" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1" fill="#fff"/><circle cx="12" cy="10.5" r="1" fill="#fff"/><circle cx="15" cy="10.5" r="1" fill="#fff"/></svg><span class="pc-dot"></span>';
    var tip = document.createElement("div"); tip.className = "pc-tip"; tip.textContent = "Questions? Ask our concierge.";
    var panel = document.createElement("section");
    panel.className = "pc-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Perc One concierge chat");
    panel.innerHTML =
      '<div class="pc-head"><span class="pc-mark">P1</span><div><strong>Perc One Concierge</strong><small>AI assistant</small></div><button class="pc-x" type="button" aria-label="Close chat">&times;</button></div>' +
      '<div class="pc-log" aria-live="polite"></div>' +
      '<div class="pc-chips"></div>' +
      '<form class="pc-form"><label class="sr-only" for="pc-in">Message</label><textarea id="pc-in" rows="1" placeholder="Ask about trips, experiences, how it works..."></textarea><button type="submit" aria-label="Send"><svg width="18" height="10" viewBox="0 0 18 10" fill="none"><path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" stroke-width="1.4"/></svg></button></form>' +
      '<p class="pc-note">AI assistant. It can make mistakes and cannot confirm prices, availability or bookings; our team confirms everything personally.</p>';
    document.body.appendChild(fab); document.body.appendChild(tip); document.body.appendChild(panel);
    document.body.classList.add("has-concierge");
    if (cfg.PREVIEW_MODE) document.body.classList.add("pc-preview");
    els = { fab: fab, tip: tip, panel: panel, log: panel.querySelector(".pc-log"), chips: panel.querySelector(".pc-chips"), form: panel.querySelector("form"), input: panel.querySelector("textarea"), send: panel.querySelector(".pc-form button") };

    fab.addEventListener("click", function () { toggle(!panel.classList.contains("open")); });
    panel.querySelector(".pc-x").addEventListener("click", function () { toggle(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("open")) toggle(false); });
    els.form.addEventListener("submit", function (e) { e.preventDefault(); ask(els.input.value); });
    els.input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(els.input.value); } });
    setTimeout(function () { if (!opened) { tip.classList.add("show"); setTimeout(function () { tip.classList.remove("show"); }, 6000); } }, 4000);
  }

  function toggle(on) {
    els.panel.classList.toggle("open", on);
    document.body.classList.toggle("pc-open", on);
    els.fab.setAttribute("aria-expanded", on ? "true" : "false");
    els.tip.classList.remove("show");
    if (on && !opened) {
      opened = true;
      bubble("bot", GREETING);
      chips(CHIPS);
      if (window.percTrack) window.percTrack("concierge_open");
    }
    if (on) setTimeout(function () { els.input.focus(); }, 200);
  }

  function bubble(who, text) {
    var d = document.createElement("div");
    d.className = "pc-msg " + (who === "me" ? "pc-me" : "pc-bot");
    d.innerHTML = "<p>" + fmt(text) + "</p>";
    els.log.appendChild(d); els.log.scrollTop = els.log.scrollHeight;
    return d;
  }
  function chips(list) {
    els.chips.innerHTML = "";
    list.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = c;
      b.addEventListener("click", function () { ask(c); });
      els.chips.appendChild(b);
    });
  }
  function consultButtons() {
    var a = document.createElement("div"); a.className = "pc-act";
    a.innerHTML = '<button type="button" class="pc-solid">Book a consultation</button><button type="button">Enquire online</button>';
    a.children[0].addEventListener("click", function () { var t = document.querySelector("[data-callback]"); toggle(false); if (t) t.click(); });
    a.children[1].addEventListener("click", function () { location.href = "enquire.html"; });
    els.log.appendChild(a); els.log.scrollTop = els.log.scrollHeight;
  }

  function saveLead(json) {
    var d; try { d = JSON.parse(json); } catch (e) { return; }
    var payload = {
      type: "callback", name: d.name || "", email: d.email || "", phone: d.phone || "", company: d.company || "",
      groupSize: d.groupSize || "", bestTime: d.bestTime || "", callFormat: d.callFormat || "", interest: d.interest || "",
      notes: "Via AI concierge chat. " + (d.summary || ""), privacy: "yes", page: location.href, referrer: document.referrer
    };
    payload.notes = ["Consultation: " + (payload.callFormat || "Video call"), payload.interest ? "Looking for: " + payload.interest : "", payload.notes].filter(Boolean).join("\n");
    var box = document.createElement("div"); box.className = "pc-saved"; box.textContent = "Sending your details to the team...";
    els.log.appendChild(box); els.log.scrollTop = els.log.scrollHeight;
    (window.percSend ? window.percSend(payload) : Promise.reject())
      .then(function (res) {
        if (!res || !res.ok) throw new Error("failed");
        box.innerHTML = "<strong>Thank you.</strong> Your details are with the Perc One team" + (res.reference ? " (reference " + esc(res.reference) + ")" : "") + ". We will be in touch to arrange your consultation.";
        if (window.percTrack) window.percTrack("concierge_lead");
      })
      .catch(function () { box.innerHTML = "Sorry, that did not send. Please use the consultation form instead."; consultButtons(); });
  }

  // Preview only: keep a copy of each question in the preview database (the live site logs to the Chat Log tab instead).
  function logPreview(asked, replied) {
    if (!(window.claude && window.claude.use)) return;
    var n = ++turn;
    window.claude.use("db").then(function (db) {
      if (!db) return;
      return db.doc("submissions/CHAT-" + sid + "-" + n).set({
        type: "chat-log", conversation: sid, page: location.pathname, asked: asked,
        replied: clean(replied), becameLead: /\[\[SAVE\]\]/.test(replied), receivedAt: new Date().toISOString()
      });
    }).catch(function () {});
  }

  function reply(messages, onText) {
    if (mode === "sample") {
      var input = [{ role: "user", content: BRIEF + "\n\n---\nThe conversation with the website visitor starts now. Reply only as the concierge.\n\nVisitor: " + messages[0].content }].concat(messages.slice(1));
      return sample(input, { cache: false, onText: function (p) { onText(p.text); } }).then(function (r) { return r.text; });
    }
    return fetch(cfg.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify({ type: "chat", messages: messages, sid: sid, page: location.pathname }), headers: { "Content-Type": "text/plain;charset=utf-8" } })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r || !r.ok) throw new Error((r && r.error) || "chat failed"); return r.text; });
  }

  function ask(text) {
    text = (text || "").trim();
    if (!text || busy) return;
    els.input.value = ""; els.chips.innerHTML = "";
    bubble("me", text);
    history.push({ role: "user", content: text.slice(0, 1500) });
    busy = true; els.send.disabled = true;
    var b = bubble("bot", ""); b.innerHTML = '<span class="pc-typing"><span></span><span></span><span></span></span>';
    var msgs = history.slice(-20);
    if (msgs[0].role !== "user") msgs = msgs.slice(1);
    reply(msgs, function (t) { var c = clean(t); if (c) { b.innerHTML = "<p>" + fmt(c) + "</p>"; els.log.scrollTop = els.log.scrollHeight; } })
      .then(function (full) {
        full = full || "";
        var shown = clean(full) || "Sorry, I didn't quite catch that. Could you rephrase?";
        b.innerHTML = "<p>" + fmt(shown) + "</p>";
        history.push({ role: "assistant", content: full });
        if (mode === "sample") logPreview(text, full);
        var m = full.match(/\[\[SAVE\]\]\s*(\{[\s\S]*\})\s*$/);
        if (m) saveLead(m[1]);
        else if (/\[\[CONSULT\]\]\s*$/.test(full)) consultButtons();
      })
      .catch(function (e) {
        history.pop();
        var msg = e && e.code === "rate_limited" ? "I'm a little busy right now. Please try again in a moment, or book a consultation with the team." : "Sorry, I can't answer right now. You can book a consultation with the team instead.";
        b.innerHTML = "<p>" + esc(msg) + "</p>";
        consultButtons();
      })
      .then(function () { busy = false; els.send.disabled = false; els.log.scrollTop = els.log.scrollHeight; });
  }

  function start() {
    if (cfg.APPS_SCRIPT_URL && cfg.CONCIERGE_ENABLED) { mode = "server"; build(); return; }
    if (!cfg.PREVIEW_MODE) return;
    var tries = 0;
    (function wait() {
      if (window.claude && window.claude.use) {
        window.claude.use("sample").then(function (s) { if (s) { sample = s; mode = "sample"; build(); } }).catch(function () {});
      } else if (tries++ < 20) setTimeout(wait, 250);
    })();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
