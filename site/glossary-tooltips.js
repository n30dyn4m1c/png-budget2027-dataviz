/* Following the kina: inline glossary definitions (edition 2027.3, phase 3).
   Definitions come from the paper's own glossary (Appendix D, dl.glossary: <dt id="g-…">term</dt><dd>definition</dd>),
   so there is one source of truth. The first use of each term in a section (and in each figure's notes) becomes a
   focusable button: hover or keyboard focus shows the definition, a click or tap pins it (with a link to the glossary),
   Escape or a click elsewhere closes it. The popover is position: fixed and clamped to the viewport, so the page
   never scrolls and nothing is clipped on a 375 px screen.
   API: KINA.glossary.terms (id -> {name, html}), KINA.glossary.scan(root) to enhance text added later. */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var dl = document.querySelector("dl.glossary");
  if (!dl) return;

  // Extra spellings of a glossary term as it appears in the text. Acronyms match case-sensitively.
  var ALIAS = {
    "g-pip": ["Public Investment Program", "PIP"],
    "g-dsip": ["District Support Improvement Program", "District Services Improvement Program", "DSIP"],
    "g-psip": ["Provincial Service Improvement Program", "PSIP"],
    "g-vote-299": ["vote 299"],
    "g-tax-debt-swap": ["tax-debt swap", "tax swap"],
    "g-counterpart-funds": ["counterpart funds", "counterpart funding"],
    "g-capital-formation": ["capital formation"],
    "g-capital-transfer": ["capital transfers", "capital transfer"],
    "g-in-kind-grant": ["in-kind grants", "in-kind grant", "in-kind donor grants"],
    "g-cheque-float": ["cheque float"],
    "g-myefo": ["Mid-Year Economic and Fiscal Outlook", "MYEFO"],
    "g-fbo": ["Final Budget Outcome", "FBO"],
    "g-treasury-bill": ["Treasury bills", "Treasury bill"],
    "g-non-resource-primary-balance": ["non-resource primary balance", "non-resource primary deficit"],
    "g-primary-balance": ["primary balance"],
    "g-non-resource-gdp": ["non-resource GDP"],
    "g-function-grants": ["function grants"],
    "g-tax-expenditure": ["tax expenditures", "tax expenditure"],
    "g-concessional-loan": ["concessional loans", "concessional loan"],
    "g-gross-financing-need": ["gross financing needs", "gross financing need"],
    "g-supplementary-budget": ["Supplementary Budget"],
    "g-ntra-retained-revenue": ["retained revenue"],
    "g-13-year-plan": ["13-year plan"],
    "g-cross-cutting-pool": ["cross-cutting pool"],
    "g-mpt": ["MPT"],
    "g-gfs": ["GFS"]
  };
  // Too common to underline on every first use.
  var SKIP = { "g-vote": 1, "g-vintage": 1, "g-appropriation": 1, "g-arrears": 1, "g-sankey-diagram": 1 };

  var terms = {}, pats = [];
  dl.querySelectorAll("dt[id]").forEach(function (dt) {
    var dd = dt.nextElementSibling;
    if (!dd || dd.tagName !== "DD") return;
    var id = dt.id;
    terms[id] = { name: dt.textContent.trim(), html: dd.innerHTML };
    if (SKIP[id]) return;
    (ALIAS[id] || [dt.textContent.trim()]).forEach(function (a) { pats.push({ id: id, a: a, cs: /^[A-Z0-9]{2,}$/.test(a) }); });
  });
  pats.sort(function (x, y) { return y.a.length - x.a.length; });
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  var RE = new RegExp("(^|[^A-Za-z0-9-])(" + pats.map(function (p) { return reEsc(p.a); }).join("|") + ")(?![A-Za-z0-9-])", "gi");
  function find(m) {
    for (var i = 0; i < pats.length; i++) {
      var p = pats[i];
      if (p.cs ? m === p.a : m.toLowerCase() === p.a.toLowerCase()) return p.id;
    }
    return null;
  }

  /* ------------------------------------------------------------------ enhance the text */
  var BLOCK = "a, button, h1, h2, h3, h4, summary, code, svg, table, .src, .d, .glossary, .rail, .topbar, .tabs, .fig-title, .views, " +
    ".fc-tabs, .fc-export, .search-modal, .entity-drawer, .units-panel, label, input, select, textarea, .gl-term, .noscript-note, .meta, script, style";
  var SCOPE = ".paper section > p, .paper section > ul li, .paper section .inbrief li, .fig .notes, .fc-cav li, " +
    ".paper-head .subtitle, .abstract p, .abstract li, .explore-head p, .block > p";
  function scopeOf(node) {
    var f = node.closest(".fig");
    if (f) return f;
    return node.closest("section, .abstract, header") || document.body;
  }
  var seen = new WeakMap();
  function scan(root) {
    (root || document).querySelectorAll(SCOPE).forEach(function (blk) {
      if (blk.closest("#app-d") || blk.closest("[lang=tpi]")) return; // English definitions: not in the Tok Pisin Brief
      var sc = scopeOf(blk), used = seen.get(sc);
      if (!used) { used = {}; seen.set(sc, used); }
      var walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || n.nodeValue.length < 3) return NodeFilter.FILTER_REJECT;
          var p = n.parentElement;
          return p && !p.closest(BLOCK) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) {
        var text = n.nodeValue, out = null, last = 0, m;
        RE.lastIndex = 0;
        while ((m = RE.exec(text))) {
          var word = m[2], id = find(word);
          var start = m.index + m[1].length;
          if (!id || used[id]) continue;
          used[id] = 1;
          out = out || document.createDocumentFragment();
          out.appendChild(document.createTextNode(text.slice(last, start)));
          var b = document.createElement("button");
          b.type = "button"; b.className = "gl-term"; b.setAttribute("data-g", id);
          b.setAttribute("aria-expanded", "false");
          b.textContent = word;
          out.appendChild(b);
          last = start + word.length;
        }
        if (out) { out.appendChild(document.createTextNode(text.slice(last))); n.parentNode.replaceChild(out, n); }
      });
    });
  }

  /* ------------------------------------------------------------------ the popover */
  var pop = document.createElement("div");
  pop.id = "gl-pop"; pop.className = "gl-pop"; pop.setAttribute("role", "tooltip"); pop.hidden = true;
  document.body.appendChild(pop);
  var cur = null, pinned = false, hideT = null, showT = null;
  function place() {
    if (!cur || pop.hidden) return;
    var r = cur.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    if (r.bottom < 0 || r.top > vh) { close(); return; }
    pop.style.maxWidth = Math.min(340, vw - 2 * m) + "px";
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), vw - w - m);
    var below = r.bottom + 8 + h <= vh - m || r.top - 8 - h < m;
    pop.style.left = left + "px";
    pop.style.top = (below ? r.bottom + 8 : r.top - 8 - h) + "px";
    pop.setAttribute("data-side", below ? "below" : "above");
  }
  function open(b, pin) {
    clearTimeout(hideT); clearTimeout(showT);
    if (cur && cur !== b) { cur.setAttribute("aria-expanded", "false"); cur.removeAttribute("aria-describedby"); }
    cur = b; pinned = !!pin;
    var t = terms[b.getAttribute("data-g")];
    if (!t) return;
    pop.innerHTML = '<p class="gl-name">' + t.name + "</p><p>" + t.html + "</p>" +
      (pin ? '<p class="gl-more"><a href="#audit/' + b.getAttribute("data-g") + '">All terms in the glossary ›</a></p>' : "");
    pop.classList.toggle("pinned", pinned);
    pop.setAttribute("role", pin ? "dialog" : "tooltip");
    if (pin) pop.setAttribute("aria-label", t.name); else pop.removeAttribute("aria-label");
    pop.hidden = false;
    b.setAttribute("aria-describedby", "gl-pop");
    b.setAttribute("aria-expanded", pin ? "true" : "false");
    place();
  }
  function close() {
    clearTimeout(hideT); clearTimeout(showT);
    pop.hidden = true; pinned = false;
    if (cur) { cur.setAttribute("aria-expanded", "false"); cur.removeAttribute("aria-describedby"); }
    cur = null;
  }
  function later() { clearTimeout(hideT); hideT = setTimeout(function () { if (!pinned) close(); }, 160); }

  document.addEventListener("pointerover", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    var b = e.target.closest && e.target.closest(".gl-term");
    if (b) { clearTimeout(hideT); if (!pinned || cur !== b) { clearTimeout(showT); showT = setTimeout(function () { if (!pinned) open(b, false); }, 120); } return; }
    if (e.target.closest && e.target.closest(".gl-pop")) { clearTimeout(hideT); return; }
  });
  document.addEventListener("pointerout", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (e.target.closest && (e.target.closest(".gl-term") || e.target.closest(".gl-pop"))) { clearTimeout(showT); later(); }
  });
  document.addEventListener("focusin", function (e) {
    var b = e.target.closest && e.target.closest(".gl-term");
    if (b && !(pinned && cur === b)) open(b, false);
  });
  document.addEventListener("focusout", function (e) {
    var b = e.target.closest && e.target.closest(".gl-term");
    if (b && !pinned) later();
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".gl-term");
    if (b) { e.preventDefault(); if (pinned && cur === b) close(); else open(b, true); return; }
    if (!pop.hidden && !(e.target.closest && e.target.closest(".gl-pop"))) close();
    if (e.target.closest && e.target.closest(".gl-pop a")) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !pop.hidden) { var b = cur; close(); if (b) b.focus(); }
  });
  window.addEventListener("scroll", function () { if (!pop.hidden) requestAnimationFrame(place); }, { passive: true });
  window.addEventListener("resize", function () { if (!pop.hidden) place(); });

  scan(document);
  K.glossary = { terms: terms, scan: scan, close: close };
})();
