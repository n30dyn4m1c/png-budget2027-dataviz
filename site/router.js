/* Following the kina: reading modes, contents rail, deep links and "Copy link".
   Loaded last, after site.js, explore.js, paper.js and story.js have drawn their charts.

   Reading modes (body[data-mode]); each section says where it shows with data-modes="...":
     brief     abstract, key findings, Figure 1, headline takeaways (Section 13.1 table)
     paper     Sections 1 to 13 with the front matter
     explorer  Section 14, the data explorer (loads site/explore-data.js on first open)
     audit     Appendices A to G (loads site/checks-data.js on first open)
   "brief-part" sections show only their [data-brief] children in Brief mode.
   Hidden sections keep their width (height 0, see site.css), so charts are drawn at the right size.

   Hash contract (canonical form; the router rewrites other forms to it):
     #<mode>                               brief | paper | explorer | audit; no hash = brief
     #<mode>/<element-id>                  #paper/s5-3   #paper/fig-4   #audit/d-D12   #brief/findings
     #paper/<figure-id>?view=<view>        figure view, e.g. #paper/fig-3?view=debt (default view is omitted)
     #explorer/<tab>                       tab: revenue | spending | projects | provinces | debt | plan
     #explorer/<tab>/<node>/<node>...      drill-down path of label slugs, e.g. #explorer/projects/health
     #explorer/<tab>/<block-id>            a chart block inside a tab, e.g. #explorer/revenue/dividends
                                           also a sub-view pane (phase 4): #explorer/spending/spending (sector flow),
                                           #explorer/projects/projects (funding flow); a drill-down path into a hidden
                                           pane reveals it (K.reveal), e.g. #explorer/spending/social-services
                                           and #explorer/projects/<sector-slug> zooms the projects treemap
     #explorer/plan/<line-slug>            a line of the 13-year plan, e.g. #explorer/plan/total-revenue
     #brief?lang=tpi                       Tok Pisin Brief (site/tok-pisin.js); English is the default and is omitted
     ...?unit=<unit>[&pop=projected]       global unit (site/units.js): real | gdp | per_capita | usd; appended to any
                                           form above, after ?view=; nominal (the default) is omitted
     #entity/<type>/<id>                   entity profile drawer (site/entity-drawer.js) over the current mode
                                           (Explorer on a fresh load): agency/245, project/201-05611,
                                           province/east-sepik, taxbreak/gst-zero-rating-on-certain-supplies
   Legacy anchors (#s5, #fig-4, #whole, #plan, #person, #capital, #explore-plan, #d-D12, #app-a, #data ...)
   still work: the router finds the element, picks the mode it shows in, and rewrites the hash.

   Hooks it sets for the other scripts: KINA.onView(figId, view), KINA.onTab(panelId), KINA.onDrill(explorer),
   KINA.onSubview(paneId) (site/explorer-viz.js sub-view tabs; replaces history). It calls KINA.reveal(id) when
   explorer-viz.js has set it, so a target inside a hidden sub-view pane is shown first.
   It uses KINA.views[figId], KINA.showTab(panelId), KINA.explorers and KINA.need(bundle). */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var body = document.body;
  var MODES = ["brief", "paper", "explorer", "audit"];
  var LABEL = { brief: "Brief", paper: "Paper", explorer: "Explorer", audit: "Audit & Data" };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobile = window.matchMedia ? window.matchMedia("(max-width: 768px)") : { matches: false };
  var mode = null, lastHash = null, preEntity = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function slugify(t) {
    return String(t == null ? "" : t).toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  K.slugify = slugify;

  /* ------------------------------------------------------------------ where an element shows */
  function modesOf(el) {
    var sec = el && el.closest ? el.closest("[data-modes]") : null;
    if (!sec) return MODES.slice();
    var list = sec.getAttribute("data-modes").split(/\s+/);
    var out = list.filter(function (m) { return MODES.indexOf(m) >= 0; });
    if (list.indexOf("brief-part") >= 0) {
      var b = el.closest("[data-brief]");
      if ((b && sec.contains(b)) || el === sec) out.push("brief");
    }
    return out;
  }
  function pickMode(el, prefer) {
    var ms = modesOf(el);
    if (prefer && ms.indexOf(prefer) >= 0) return prefer;
    // Paper is the natural home of anything that is also in the Brief, except the Brief's own items.
    if (ms.indexOf("paper") >= 0 && !(ms.indexOf("brief") >= 0 && el.closest("[data-brief]"))) return "paper";
    return ms[0] || "paper";
  }

  /* ------------------------------------------------------------------ explorer tabs and drill-downs */
  function tabKey(panelId) { return panelId.replace(/^explore-/, ""); }
  function panelOf(key) { var p = document.getElementById("explore-" + key); return p && p.classList.contains("tabpanel") ? p : null; }
  function primaryExplorer(panel) {
    var list = (K.explorers || []).filter(function (x) { return x.el && panel.contains(x.el); });
    list.sort(function (a, b) { return a.el.compareDocumentPosition(b.el) & 2 ? 1 : -1; });
    return list[0] || null;
  }
  function currentTab() {
    var p = $(".tabpanel.on");
    return p ? tabKey(p.id) : "revenue";
  }

  /* ------------------------------------------------------------------ parse and format */
  function parse(hash) {
    var h = (hash || "").replace(/^#/, "");
    var q = "", i = h.indexOf("?");
    if (i >= 0) { q = h.slice(i + 1); h = h.slice(0, i); }
    var params = {};
    q.split("&").forEach(function (kv) {
      if (!kv) return;
      var p = kv.split("=");
      try { params[decodeURIComponent(p[0])] = decodeURIComponent(p.slice(1).join("=")); } catch (e) { /* ignore */ }
    });
    var segs = h.split("/").filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var st = { mode: "brief", target: null, tab: null, nodes: [], params: params };
    if (!segs.length) return st;
    if (segs[0] === "entity" && segs[1] && segs[2]) {
      st.mode = mode || "explorer";
      st.entity = { type: segs[1], id: segs.slice(2).join("/") };
      return st;
    }
    if (MODES.indexOf(segs[0]) >= 0) {
      st.mode = segs[0];
      if (st.mode === "explorer") {
        if (segs[1] && panelOf(segs[1])) {
          st.tab = segs[1];
          var rest = segs.slice(2), blk = rest[0] && document.getElementById(rest[0]);
          if (blk && panelOf(st.tab).contains(blk)) st.target = rest[0];
          else st.nodes = rest.map(slugify);
        } else if (segs[1] && document.getElementById(segs[1])) st.target = segs[1];
      } else if (segs[1]) st.target = segs[1];
      return st;
    }
    // Legacy: a bare element id.
    var el = document.getElementById(segs.join("/"));
    if (!el) return st;
    var panel = el.classList.contains("tabpanel") ? el : el.closest(".tabpanel");
    if (panel) {
      st.mode = "explorer"; st.tab = tabKey(panel.id);
      if (el !== panel && el !== panel.firstElementChild) st.target = el.id;
      return st;
    }
    st.mode = pickMode(el, mode);
    st.target = el.id;
    return st;
  }
  function query(st) {
    var q = [];
    if (!st.entity && st.params && st.params.view) q.push("view=" + encodeURIComponent(st.params.view));
    // Language of the Brief (site/tok-pisin.js): only on Brief hashes.
    var lg = !st.entity && st.mode === "brief" && K.lang ? K.lang.params() : {};
    Object.keys(lg).forEach(function (k) { q.push(k + "=" + encodeURIComponent(lg[k])); });
    var u = K.units ? K.units.params() : {};
    Object.keys(u).forEach(function (k) { q.push(k + "=" + encodeURIComponent(u[k])); });
    return q.length ? "?" + q.join("&") : "";
  }
  function format(st) {
    if (st.entity) return "#entity/" + st.entity.type + "/" + encodeURIComponent(st.entity.id) + query(st);
    var h = "#" + st.mode;
    if (st.mode === "explorer") {
      if (st.tab) h += "/" + st.tab;
      if (st.target) h += "/" + encodeURIComponent(st.target);
      else if (st.nodes && st.nodes.length) h += "/" + st.nodes.map(encodeURIComponent).join("/");
    } else if (st.target) h += "/" + encodeURIComponent(st.target);
    return h + query(st);
  }
  function absolute(hash) { return location.href.split("#")[0] + hash; }

  /* ------------------------------------------------------------------ modes */
  function setMode(m) {
    if (MODES.indexOf(m) < 0) m = "brief";
    var changed = m !== mode;
    mode = m;
    body.setAttribute("data-mode", m);
    $$("[data-mode-link]").forEach(function (a) {
      if (a.closest(".modes") || a.classList.contains("tb-brand")) {
        if (a.classList.contains("tb-brand")) return;
        if (a.getAttribute("data-mode-link") === m) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      }
    });
    $$(".rail-group").forEach(function (g) { g.classList.toggle("current", g.getAttribute("data-mode") === m); });
    if (m === "explorer" && K.need) K.need("explore").catch(function () {});
    if (m === "audit" && K.need) K.need("checks").catch(function () {});
    if (changed) { spy(); announce(LABEL[m] + " mode"); }
    return changed;
  }

  function scrollToEl(el) {
    if (!el) return;
    el.scrollIntoView({ block: "start", behavior: "auto" });
  }

  function apply(st, opt) {
    opt = opt || {};
    if (st.entity) {
      if (!isEntity(lastHash)) preEntity = lastHash || "#" + st.mode;
      setMode(st.mode);
      lastHash = format(st);
      if (st.mode === "explorer" && K.showTab && !$(".tabpanel.on")) K.showTab("explore-" + currentTab());
      if (K.renderEntity) K.renderEntity(st.entity.type, st.entity.id);
      return;
    }
    if (K.hideEntityDrawer) K.hideEntityDrawer();
    var changed = setMode(st.mode);
    lastHash = format(st);
    if (st.mode === "explorer") {
      var key = st.tab || currentTab();
      if (K.showTab) K.showTab("explore-" + key);
      markRail();
      var after = function () {
        var panel = panelOf(key), ex = panel && primaryExplorer(panel);
        // Sub-views (site/explorer-viz.js): a target or drill-down inside a hidden sub-view shows that sub-view first.
        if (K.reveal) K.reveal(st.target ? document.getElementById(st.target) : ex && st.nodes && st.nodes.length && key !== "plan" ? ex.el : null);
        var planLine = key === "plan" && st.nodes && st.nodes.length && K.planLine;
        if (planLine) K.planLine(st.nodes[0]);
        else if (ex && st.nodes && st.nodes.length) ex.focusPath(st.nodes, slugify);
        if (!opt.scroll) return;
        if (planLine) scrollToEl(document.getElementById("plan-lines"));
        else if (st.target) scrollToEl(document.getElementById(st.target));
        else if (ex && st.nodes && st.nodes.length) scrollToEl(ex.el.closest(".block") || ex.el);
        else window.scrollTo(0, 0); // the explorer starts at the top of the page in this mode
      };
      if (K.need) K.need("explore").then(after, after); else after();
      if (opt.scroll && changed && !st.target && !(st.nodes && st.nodes.length)) window.scrollTo(0, 0);
      return;
    }
    var el = st.target && document.getElementById(st.target);
    if (el && st.params.view && K.views && K.views[st.target]) K.views[st.target](st.params.view);
    if (opt.scroll) {
      if (el) {
        scrollToEl(el);
        // Content above may still settle (fonts, lazy tables): check once more.
        setTimeout(function () { var r = el.getBoundingClientRect(); if (Math.abs(r.top - topOffset()) > 40) scrollToEl(el); }, 250);
      } else window.scrollTo(0, 0);
    }
    if (st.mode === "audit" && el && K.need) K.need("checks").then(function () { if (opt.scroll) scrollToEl(el); }, function () {});
  }
  function topOffset() { var tb = document.getElementById("topbar"); return tb ? tb.offsetHeight + 12 : 0; }

  function go(st, push) {
    var h = format(st);
    try {
      if (push && h !== location.hash) history.pushState(null, "", h);
      else history.replaceState(null, "", h);
    } catch (e) { /* file:// in some browsers */ }
    apply(st, { scroll: true });
  }
  function replace(st) {
    var h = format(st);
    lastHash = h;
    try { history.replaceState(null, "", h); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ hooks from the charts */
  K.onView = function (figId, view) {
    if (mode !== "paper" && mode !== "brief") return;
    var box = document.getElementById(figId);
    var views = box && box.querySelector(".views");
    var def = views && views.getAttribute("data-default");
    replace({ mode: mode, target: figId, params: view && view !== def ? { view: view } : {} });
  };
  K.onTab = function (panelId) {
    if (mode !== "explorer") return;
    replace({ mode: "explorer", tab: tabKey(panelId), nodes: [], params: {} });
    markRail();
  };
  // A sub-view tab inside an explorer tab (site/explorer-viz.js): #explorer/<tab>/<sub-view block id>.
  K.onSubview = function (id) {
    var el = document.getElementById(id), panel = el && el.closest(".tabpanel");
    if (mode !== "explorer" || !panel) return;
    replace({ mode: "explorer", tab: tabKey(panel.id), target: id, nodes: [], params: {} });
  };
  K.onDrill = function (ex) {
    if (mode !== "explorer" || !ex.el) return;
    var panel = ex.el.closest(".tabpanel");
    if (!panel || primaryExplorer(panel) !== ex) return;
    var nodes = ex.path(ex.focus).slice(1).map(function (n) { return slugify(ex.lab(n)); });
    replace({ mode: "explorer", tab: tabKey(panel.id), nodes: nodes, params: {} });
  };

  /* ------------------------------------------------------------------ links */
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href^='#']");
    if (!a) return;
    var href = a.getAttribute("href");
    if (a.getAttribute("data-action") === "print") { e.preventDefault(); if (K.print) K.print(); else window.print(); return; }
    if (href === "#" || href === "#main") return;
    var st;
    var forced = a.getAttribute("data-mode-link");
    if (forced && (a.closest(".modes") || a.classList.contains("tb-brand") || a.closest(".rail-mode"))) {
      st = { mode: forced, target: null, tab: null, nodes: [], params: {} };
    } else {
      st = parse(href);
      if (forced && forced !== st.mode && st.target) {
        var el = document.getElementById(st.target);
        if (el && modesOf(el).indexOf(forced) >= 0) st.mode = forced;
      }
    }
    e.preventDefault();
    closeDrawer();
    go(st, true);
  });
  function isEntity(h) { return /^#entity\//.test(h || ""); }
  function onNav() {
    if (location.hash === lastHash) return;
    var st = parse(location.hash);
    if (K.units && st.params && st.params.unit) K.units.fromParams(st.params);
    if (K.lang && !st.entity && st.mode === "brief") K.lang.fromParams(st.params);
    // Back from a profile to the page it was opened on: just close the drawer, keep the scroll position.
    if (isEntity(lastHash) && !st.entity && (location.hash || "") === (preEntity || "")) {
      lastHash = location.hash;
      if (K.hideEntityDrawer) K.hideEntityDrawer();
      return;
    }
    var canon = format(st);
    if (canon !== location.hash && location.hash) { try { history.replaceState(null, "", canon); } catch (e) { /* ignore */ } }
    apply(st, { scroll: true });
  }
  window.addEventListener("popstate", onNav);
  window.addEventListener("hashchange", onNav);

  /* ------------------------------------------------------------------ copy link */
  var live = document.createElement("p");
  live.className = "visually-hidden"; live.setAttribute("aria-live", "polite"); live.id = "router-status";
  body.appendChild(live);
  function announce(msg) { live.textContent = ""; setTimeout(function () { live.textContent = msg; }, 30); }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px";
      body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }
  function linkFor(id, isFig) {
    var el = document.getElementById(id);
    if (!el) return absolute("#" + mode);
    var panel = el.closest(".tabpanel");
    var st;
    if (panel) {
      st = { mode: "explorer", tab: tabKey(panel.id), target: el === panel.firstElementChild ? null : id, nodes: [], params: {} };
      if (!st.target) {
        var ex = primaryExplorer(panel);
        if (ex && ex.el && el.contains(ex.el)) st.nodes = ex.path(ex.focus).slice(1).map(function (n) { return slugify(ex.lab(n)); });
      }
    } else {
      st = { mode: pickMode(el, mode), target: id, params: {} };
      if (isFig) {
        var views = el.querySelector(".views"), on = views && views.querySelector('button[aria-pressed="true"]');
        var v = on && on.getAttribute("data-view");
        if (v && v !== views.getAttribute("data-default")) st.params.view = v;
      }
    }
    return absolute(format(st));
  }
  var ICON = '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14"><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  function addCopy(host, id, what, isFig) {
    if (!host || !id || host.querySelector(".copylink")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "copylink";
    b.setAttribute("aria-label", "Copy link to " + what);
    b.title = "Copy link to " + what;
    b.innerHTML = ICON; // no text node: Save image reads the heading's text
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var url = linkFor(id, isFig);
      var done = function () {
        b.setAttribute("data-copied", "");
        announce("Link copied");
        clearTimeout(b._t); b._t = setTimeout(function () { b.removeAttribute("data-copied"); }, 1800);
      };
      copyText(url).then(done, function () { window.prompt("Copy this link:", url); });
    });
    host.appendChild(b);
  }
  function plain(el) { return (el.textContent || "").replace(/\s+/g, " ").trim(); }
  function initCopy() {
    $$(".paper > section > h2, .abstract > h2").forEach(function (h) {
      var sec = h.closest("section");
      var id = h.id || (sec && sec.id);
      if (id) addCopy(h, id, plain(h) || "this section");
    });
    $$(".paper section h3[id]").forEach(function (h) { addCopy(h, h.id, plain(h)); });
    $$(".fig[id] > .fig-title").forEach(function (t) { var f = t.closest(".fig"); addCopy(t, f.id, plain(t).replace(/\..*$/, ""), true); });
    $$("#explore .block[id] > h2").forEach(function (h) { addCopy(h, h.closest(".block").id, plain(h)); });
  }

  /* ------------------------------------------------------------------ contents rail and scrollspy */
  var rail = document.getElementById("rail"), toggle = document.getElementById("rail-toggle");
  var closeBtn = document.getElementById("rail-close"), scrim = document.getElementById("rail-scrim");
  var STORE = "kina.rail.collapsed";
  function store(k, v) { try { if (v == null) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function syncToggle() {
    if (!toggle) return;
    var open = mobile.matches ? body.classList.contains("drawer-open") : !body.classList.contains("rail-collapsed");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.title = open ? "Hide contents" : "Show contents";
  }
  function openDrawer() {
    body.classList.add("drawer-open");
    if (scrim) scrim.hidden = false;
    syncToggle();
    var first = rail && rail.querySelector(".rail-group.current ol a, .rail-group.current a");
    if (first) first.focus({ preventScroll: true });
  }
  function closeDrawer(restore) {
    if (!body.classList.contains("drawer-open")) return;
    body.classList.remove("drawer-open");
    if (scrim) scrim.hidden = true;
    syncToggle();
    if (restore && toggle) toggle.focus();
  }
  function setCollapsed(c) {
    body.classList.toggle("rail-collapsed", c);
    store(STORE, c ? "1" : "0");
    syncToggle();
  }
  if (toggle) toggle.addEventListener("click", function () {
    if (mobile.matches) { if (body.classList.contains("drawer-open")) closeDrawer(true); else openDrawer(); }
    else setCollapsed(!body.classList.contains("rail-collapsed"));
  });
  if (closeBtn) closeBtn.addEventListener("click", function () { if (mobile.matches) closeDrawer(true); else setCollapsed(true); });
  if (scrim) scrim.addEventListener("click", function () { closeDrawer(true); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDrawer(true); });
  if (mobile.addEventListener) mobile.addEventListener("change", function () { closeDrawer(); syncToggle(); });
  else if (mobile.addListener) mobile.addListener(function () { closeDrawer(); syncToggle(); });
  if (store(STORE) === "1") body.classList.add("rail-collapsed");

  var io = null;
  function railLinks() { return $$(".rail-group.current ol a"); }
  function markRail(id) {
    var links = railLinks();
    if (mode === "explorer") id = "explore-" + currentTab();
    if (!id) return;
    links.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
  }
  function spy() {
    if (io) { io.disconnect(); io = null; }
    if (mode === "explorer") { markRail(); return; }
    if (!("IntersectionObserver" in window)) return;
    var ids = railLinks().map(function (a) { return a.getAttribute("href").slice(1); });
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting || !e.target.offsetHeight) return;
        markRail(e.target.id);
      });
    }, { rootMargin: "-12% 0px -78% 0px" });
    ids.forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    if (ids.length) markRail(ids[0]);
  }

  /* ------------------------------------------------------------------ boot */
  initCopy();
  syncToggle();
  body.classList.add("has-router");
  var start = parse(location.hash);
  if (K.lang && !start.entity && start.mode === "brief") K.lang.fromParams(start.params);
  if (location.hash) {
    if ("scrollRestoration" in history && (start.target || (start.nodes && start.nodes.length))) history.scrollRestoration = "manual";
    var canon = format(start);
    if (canon !== location.hash) { try { history.replaceState(null, "", canon); } catch (e) { /* ignore */ } }
    apply(start, { scroll: !!(start.target || (start.nodes && start.nodes.length) || start.tab) });
  } else {
    apply(start, { scroll: false });
    lastHash = "";
  }
  // Close the profile drawer (its close button, Esc, the scrim): back to the hash it was opened from.
  function closeEntity() {
    var back = preEntity != null ? preEntity : "#" + (mode || "brief");
    if (!back || back === "#") back = "#" + (mode || "brief");
    lastHash = back;
    try { history.pushState(null, "", back); } catch (e) { /* ignore */ }
    if (K.hideEntityDrawer) K.hideEntityDrawer();
  }
  // Rewrite the current hash after a setting that lives in its query changes (the Brief's language).
  function sync() {
    var st = parse(location.hash);
    if (st.entity) return;
    replace(st);
  }
  K.router = { parse: parse, format: format, go: function (h) { go(parse(h), true); }, mode: function () { return mode; }, sync: sync,
    closeEntity: closeEntity, linkFor: linkFor, copy: copyText };
})();
