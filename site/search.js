/* Following the kina: omni-search (Ctrl+K / Cmd+K, or the Search button in the top bar).

   Searches every agency, project, province, tax break, 13-year-plan line, paper figure and glossary
   term in site/search-index.js (window.SEARCH, lazy bundle "search": loaded the first time search
   opens). Matching is client-side: every word typed must appear (substring) in the name or its
   details; a word with no substring match may match its letters in order (fuzzy), ranked lower.
   Agencies, projects, provinces and tax breaks open their profile (KINA.openEntityDrawer);
   plan lines open the 13-year-plan explorer, figures the paper, glossary terms Appendix D. */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var ORDER = ["agency", "project", "province", "taxbreak", "plan", "figure", "glossary"];
  var BADGE = { agency: "Agency", project: "Project", province: "Province", taxbreak: "Tax Break", plan: "Fiscal Plan", figure: "Figure", glossary: "Glossary" };
  var GROUP = { agency: "Agencies", project: "Projects", province: "Provinces", taxbreak: "Tax breaks", plan: "13-year plan lines", figure: "Figures", glossary: "Glossary" };
  var PER_GROUP = 6, MAX = 40;
  var f1 = function (v) { return v == null ? "–" : "K" + d3.format(",.1f")(v) + "m"; };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, ""); }

  /* ------------------------------------------------------------------ entries */
  var entries = null;
  function buildEntries(ix) {
    var out = [];
    function add(type, o, label, sub, value, extra) {
      out.push({ type: type, id: o.id, label: label, sub: sub, value: value, nl: norm(label), ns: norm(sub + " " + (extra || "")) });
    }
    ix.byType.agency.forEach(function (a) { add("agency", a, a.name, "Vote " + a.id + " · " + a.sector, f1(a.v[2]), a.aka); });
    ix.byType.project.forEach(function (p) {
      add("project", p, p.name, p.agency + (p.location ? " · " + p.location : ""), f1(p.v[0]), (p.pip || "") + " " + p.funding + " " + p.sector);
    });
    ix.byType.province.forEach(function (p) { add("province", p, p.name, p.agency + " · " + d3.format(",")(p.pop) + " people", f1(p.v[2]), p.name === "NCD" ? "National Capital District Port Moresby" : ""); });
    ix.byType.taxbreak.forEach(function (t) { add("taxbreak", t, t.name, t.tax + " · 2025", f1(t.v[2]), "tax expenditure exemption"); });
    ix.byType.plan.forEach(function (l) {
      var v = l.y2027_in_2027, val = v == null ? "" : l.unit === "percent" ? d3.format(".1f")(v) + "%" : l.unit === "count" ? d3.format(",")(v) : f1(v);
      add("plan", l, l.name, "13-year plan, Volume 1 Table 1" + (val ? " · 2027: " + val : ""), "", "fiscal plan table 1");
    });
    ix.byType.figure.forEach(function (f) { add("figure", f, "Figure " + f.no + ". " + f.name, "Discussion paper", "", "chart fig"); });
    ix.byType.glossary.forEach(function (g) { add("glossary", g, g.name, g.def, "", "definition term"); });
    return out;
  }

  /* ------------------------------------------------------------------ matching */
  // Letters in order, starting at the start of a word and spread over at most 2.5x the word's length.
  function subseq(hay, w) {
    for (var st = hay.indexOf(w[0]); st >= 0; st = hay.indexOf(w[0], st + 1)) {
      if (st > 0 && /[a-z0-9]/.test(hay[st - 1])) continue;
      var pos = [st], j = 1;
      for (var i = st + 1; i < hay.length && j < w.length && i - st < w.length * 2.5; i++) if (hay[i] === w[j]) { pos.push(i); j++; }
      if (j === w.length) return pos;
    }
    return null;
  }
  function score(e, words, fuzzy) {
    var s = 0, hl = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i], k = e.nl.indexOf(w);
      if (k >= 0) {
        s += k === 0 ? 60 : /[^a-z0-9]/.test(e.nl[k - 1]) ? 40 : 22;
        hl.push([k, k + w.length]);
      } else if (e.ns.indexOf(w) >= 0) {
        s += 8;
      } else if (fuzzy && w.length >= 3) {
        var p = subseq(e.nl, w);
        if (!p) return null;
        s += 3;
        p.forEach(function (x) { hl.push([x, x + 1]); });
      } else return null;
    }
    if (e.nl === words.join(" ")) s += 80;
    s -= Math.min(e.label.length, 120) / 40; // shorter names first, all else equal
    return { s: s, hl: hl };
  }
  function highlight(text, ranges) {
    if (!ranges.length) return esc(text);
    // labels and normalised labels align except where NFD added marks; fall back to plain text then.
    if (norm(text).length !== text.length) return esc(text);
    var mark = new Array(text.length + 1).join("0").split("");
    ranges.forEach(function (r) { for (var i = r[0]; i < r[1]; i++) mark[i] = "1"; });
    var out = "", on = false;
    for (var i = 0; i < text.length; i++) {
      if (mark[i] === "1" && !on) { out += "<mark>"; on = true; }
      if (mark[i] !== "1" && on) { out += "</mark>"; on = false; }
      out += esc(text[i]);
    }
    return out + (on ? "</mark>" : "");
  }
  function search(q) {
    var words = norm(q).split(/[^a-z0-9%.&]+/).filter(Boolean);
    if (!words.length) return [];
    var hits = [];
    var run = function (fuzzy) {
      hits = [];
      entries.forEach(function (e) { var r = score(e, words, fuzzy); if (r) hits.push({ e: e, s: r.s, hl: r.hl }); });
    };
    run(false);
    if (hits.length < 5) run(true); // fuzzy only when exact words find little
    hits.sort(function (a, b) { return b.s - a.s; });
    var groups = {}, total = 0;
    hits.forEach(function (h) { (groups[h.e.type] = groups[h.e.type] || []).push(h); });
    // Groups in the order of their best match (ties: the fixed order).
    var order = ORDER.filter(function (t) { return groups[t]; }).sort(function (a, b) {
      return (groups[b][0].s - groups[a][0].s) || ORDER.indexOf(a) - ORDER.indexOf(b);
    });
    return order.map(function (t) {
      var all = groups[t], shown = all.slice(0, Math.max(1, Math.min(PER_GROUP, MAX - total)));
      total += shown.length;
      return { type: t, hits: shown, more: all.length - shown.length };
    });
  }

  /* ------------------------------------------------------------------ the modal */
  var modal, input, list, foot, opts = [], active = -1, lastFocus = null, timer = null;
  function build() {
    if (modal) return;
    modal = document.createElement("div");
    modal.className = "search-modal"; modal.hidden = true;
    modal.innerHTML =
      '<div class="sm-scrim" data-close></div>' +
      '<div class="sm-box" role="dialog" aria-modal="true" aria-label="Search the Budget data">' +
      '<div class="sm-field"><svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '<input type="search" id="sm-input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sm-list" autocomplete="off" spellcheck="false" placeholder="Search agencies, projects, provinces, tax breaks, plan lines…">' +
      '<button type="button" class="sm-esc" data-close aria-label="Close search">Esc</button></div>' +
      '<div class="sm-results" id="sm-list" role="listbox" aria-label="Results"></div>' +
      '<p class="sm-foot" aria-live="polite"></p></div>';
    document.body.appendChild(modal);
    input = modal.querySelector("input"); list = modal.querySelector(".sm-results"); foot = modal.querySelector(".sm-foot");
    modal.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) close(); });
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(render, 40); });
    input.addEventListener("keydown", onKey);
    list.addEventListener("click", function (e) {
      var o = e.target.closest("[role=option]");
      if (o) choose(+o.getAttribute("data-i"));
      var t = e.target.closest("[data-try]");
      if (t) { input.value = t.getAttribute("data-try"); render(); input.focus(); }
    });
    list.addEventListener("mousemove", function (e) {
      var o = e.target.closest("[role=option]");
      if (o && +o.getAttribute("data-i") !== active) setActive(+o.getAttribute("data-i"), true);
    });
    modal.querySelector(".sm-box").addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return; // keep focus in the dialog
      var f = [input, modal.querySelector(".sm-esc")];
      e.preventDefault();
      (document.activeElement === f[0] ? f[1] : f[0]).focus();
    });
  }
  function emptyState() {
    var n = window.SEARCH ? window.SEARCH.counts : null;
    list.innerHTML = '<div class="sm-empty">' + (n ? "<p>" + [
      [n.agency, "agencies"], [n.project, "project lines"], [n.province, "provinces"], [n.taxbreak, "tax breaks"],
      [n.plan, "plan lines"], [n.figure, "figures"], [n.glossary, "glossary terms"]].map(function (x) { return "<b>" + x[0] + "</b> " + x[1]; }).join(" · ") + "</p>" : "") +
      '<p>Try: ' + ["health", "Morobe", "GST zero", "interest", "Kokopo", "teachers", "vote"].map(function (t) {
        return '<button type="button" class="sm-try" data-try="' + t + '">' + t + "</button>";
      }).join(" ") + "</p></div>";
    opts = []; active = -1;
    input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant");
    foot.innerHTML = "<kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close";
  }
  function render() {
    if (!entries) return;
    var q = input.value.trim();
    if (!q) return emptyState();
    var groups = search(q), html = "", i = 0, n = 0;
    opts = [];
    groups.forEach(function (g) {
      html += '<div class="sm-group" role="presentation"><p class="sm-gh" role="presentation">' + GROUP[g.type] + "</p>";
      g.hits.forEach(function (h) {
        var e = h.e;
        opts.push(e);
        html += '<div class="sm-opt" role="option" id="sm-o' + i + '" data-i="' + i + '" aria-selected="false">' +
          '<span class="badge b-' + e.type + '">' + BADGE[e.type] + "</span>" +
          '<span class="sm-text"><span class="sm-label">' + highlight(e.label, h.hl) + '</span><span class="sm-sub">' + esc(e.sub) + "</span></span>" +
          (e.value ? '<span class="sm-val">' + esc(e.value) + "</span>" : "") + "</div>";
        i++;
      });
      if (g.more > 0) html += '<p class="sm-more">+ ' + g.more + " more in " + GROUP[g.type].toLowerCase() + ": add a word to narrow</p>";
      html += "</div>";
      n += g.hits.length + g.more;
    });
    list.innerHTML = html || '<div class="sm-empty"><p>No matches for “' + esc(q) + '”.</p></div>';
    input.setAttribute("aria-expanded", opts.length ? "true" : "false");
    foot.textContent = n ? n + " match" + (n > 1 ? "es" : "") : "No matches";
    setActive(opts.length ? 0 : -1);
  }
  function setActive(i, noScroll) {
    var prev = list.querySelector(".sm-opt.on");
    if (prev) { prev.classList.remove("on"); prev.setAttribute("aria-selected", "false"); }
    active = i;
    if (i < 0) { input.removeAttribute("aria-activedescendant"); return; }
    var el = document.getElementById("sm-o" + i);
    el.classList.add("on"); el.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", el.id);
    if (!noScroll) el.scrollIntoView({ block: "nearest" });
  }
  function onKey(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!opts.length) return;
      e.preventDefault();
      var d = e.key === "ArrowDown" ? 1 : -1;
      setActive((active + d + opts.length) % opts.length);
    } else if (e.key === "Home" && opts.length && e.ctrlKey) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && opts.length && e.ctrlKey) { e.preventDefault(); setActive(opts.length - 1); }
    else if (e.key === "Enter") { if (active >= 0) { e.preventDefault(); choose(active); } }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (input.value) { input.value = ""; render(); } else close(); }
  }
  function choose(i) {
    var e = opts[i];
    if (!e) return;
    close(true);
    var go = function (h) { if (K.router) K.router.go(h); else location.hash = h; };
    if (e.type === "plan") go("#explorer/plan/" + e.id);
    else if (e.type === "figure") go("#paper/" + e.id);
    else if (e.type === "glossary") go("#audit/" + e.id);
    else K.openEntityDrawer(e.type, e.id);
  }

  function open() {
    build();
    if (!modal.hidden) { input.focus(); input.select(); return; }
    lastFocus = document.activeElement;
    modal.hidden = false;
    K.searchOpen = true;
    document.body.classList.add("search-open");
    input.focus();
    if (!entries) {
      list.innerHTML = '<div class="sm-empty"><p>Loading the index…</p></div>';
      K.entityIndex().then(function (ix) { entries = buildEntries(ix); render(); },
        function () { list.innerHTML = '<div class="sm-empty"><p>Could not load site/search-index.js. Reload the page to try again.</p></div>'; });
    } else render();
    if (btn) btn.setAttribute("aria-expanded", "true");
  }
  function close(keepFocus) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    K.searchOpen = false;
    document.body.classList.remove("search-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (!keepFocus && lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  K.openSearch = open;
  K.closeSearch = close;

  /* ------------------------------------------------------------------ top-bar button and shortcut */
  var slot = document.getElementById("slot-search"), btn = null;
  if (slot) {
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    slot.removeAttribute("aria-hidden");
    slot.classList.add("filled");
    slot.innerHTML = '<button type="button" class="tb-search" aria-haspopup="dialog" aria-expanded="false" aria-keyshortcuts="' + (mac ? "Meta+K" : "Control+K") + '" title="Search (' + (mac ? "⌘K" : "Ctrl+K") + ')">' +
      '<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '<span class="tbs-label">Search</span><kbd class="tbs-kbd">' + (mac ? "⌘K" : "Ctrl K") + "</kbd></button>";
    btn = slot.querySelector("button");
    btn.addEventListener("click", open);
  }
  document.addEventListener("keydown", function (e) {
    if (!(e.key === "k" || e.key === "K") || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    var t = e.target, tag = t && t.tagName;
    if (modal && !modal.hidden) { e.preventDefault(); input.focus(); input.select(); return; }
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
    e.preventDefault();
    open();
  });
  // Warm the index when the reader hovers or focuses the button.
  if (btn) ["pointerenter", "focus"].forEach(function (ev) { btn.addEventListener(ev, function () { K.need("search").catch(function () {}); }, { once: true }); });
})();
