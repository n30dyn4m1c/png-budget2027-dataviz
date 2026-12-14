/* Following the kina: the global unit switcher (edition 2027.3, phase 3).
   Loaded after core.js and site/units-data.js (window.UNITS, written by scripts/build_site_data.py from
   data/source/external_context.csv) and before every chart script, so charts draw in the chosen unit first time.

   Units (URL: ?unit=nominal|real|gdp|per_capita|usd on any hash; nominal is the default and is omitted):
     nominal     kina as printed (kina millions, or kina per person for per-person charts)
     real        real 2027 kina: nominal / implicit GDP deflator of the value's year (2027 = 1; derived figure D31)
     gdp         per cent of nominal GDP of the value's year, from the Table 1 of the value's own Budget
     per_capita  kina per person; 2024 census count by default, or (?pop=projected) census x (1 + g)^(year - 2024)
                 with g the 2011-2024 intercensal growth rate (D32; the 2011 count awaits author verification)
     usd         US dollars at one fixed rate (external_context.csv fx_usd_per_kina; marked provisional on the
                 page while its verification_status is needs_author_verification)

   API (window.KINA.units):
     current() -> unit id                      set(id, {silent})      onChange(fn)  (fn(unit) after every change)
     popBase() -> "census" | "projected"       setPopBase(b)
     convert(v, ctx) -> number | null          v in kina millions, or kina per person with ctx.perPerson
                                               ctx: {year, vintage: 2026|2027 (GDP of which Budget), perPerson, unit}
     fmt(v, ctx) -> "K8.2bn" | "4.7%" | "K801" | "US$2.0bn" (null -> "–"); fmt.num(v, ctx) -> the number only
     factor(ctx) -> convert(1, ctx) for single-year charts (scale the domain and the ticks)
     tick(ctx) -> d3 tick formatter for values already converted
     label(ctx) -> plain-language unit line, e.g. "Real 2027 kina (prices of 2027, GDP deflator)"
     native(card, reason)   shows (reason string) or hides (null) the "shown in native units" badge on a figure card
   Values that cannot be converted (a year outside 2018-2034) return null; charts then keep native units. */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var U = window.UNITS;
  var LIST = [
    { id: "nominal", label: "Nominal kina", short: "Nominal K" },
    { id: "real", label: "Real 2027 kina", short: "Real 2027 K" },
    { id: "gdp", label: "% of GDP", short: "% of GDP" },
    { id: "per_capita", label: "Per capita", short: "Per capita" },
    { id: "usd", label: "US dollars", short: "US$" }
  ];
  var IDS = LIST.map(function (u) { return u.id; });
  var unit = "nominal", pop = "census", listeners = [];

  function hashParams(h) {
    var out = {}, i = (h || "").indexOf("?");
    if (i < 0) return out;
    h.slice(i + 1).split("&").forEach(function (kv) {
      var p = kv.split("=");
      try { out[decodeURIComponent(p[0])] = decodeURIComponent(p.slice(1).join("=")); } catch (e) { /* ignore */ }
    });
    return out;
  }
  var start = hashParams(location.hash);
  if (U && IDS.indexOf(start.unit) >= 0) unit = start.unit;
  if (start.pop === "projected") pop = "projected";

  function yi(y) { return U ? U.years.indexOf(+y) : -1; }
  function fxProvisional() { return !U || U.fx.status === "needs_author_verification"; }
  function popOf(y) {
    if (pop === "projected") { var i = yi(y); return i >= 0 ? U.pop_proj[i] : null; }
    return U.pop.census;
  }

  function convert(v, ctx) {
    ctx = ctx || {};
    var u = ctx.unit || unit;
    if (v == null || isNaN(v)) return null;
    if (u === "nominal" || !U) return v;
    var y = ctx.year == null ? U.base_year : +ctx.year, i = yi(y);
    if (ctx.perPerson) {
      // v is kina per person (on the 2024 census count). Rebase when the projected population is chosen.
      var pp = v;
      if (u === "per_capita") { if (pop === "projected") { if (i < 0) return null; pp = v * U.pop.census / U.pop_proj[i]; } return pp; }
      if (u === "real") return i < 0 ? null : v / U.defl[i];
      if (u === "usd") return v * U.fx.rate;
      if (u === "gdp") { if (i < 0) return null; var g = (ctx.vintage === 2026 ? U.gdp26 : U.gdp27)[i]; return g ? 100 * v * U.pop.census / (g * 1e6) : null; }
      return null;
    }
    if (u === "real") return i < 0 ? null : v / U.defl[i];
    if (u === "usd") return v * U.fx.rate;
    if (u === "gdp") { if (i < 0) return null; var gd = (ctx.vintage === 2026 ? U.gdp26 : U.gdp27)[i]; return gd ? 100 * v / gd : null; }
    if (u === "per_capita") { var p = popOf(y); return p ? v * 1e6 / p : null; }
    return null;
  }

  var f0 = function (v) { return d3.format(",.0f")(v); }, f1 = function (v) { return d3.format(",.1f")(v); };
  function sign(v) { return v < 0 ? "−" : ""; }
  function money(v, pre) { // v in millions of (kina | dollars)
    var a = Math.abs(v);
    if (a >= 1000) return sign(v) + pre + f1(a / 1000) + "bn";
    if (a >= 10) return sign(v) + pre + f0(a) + "m";
    return sign(v) + pre + (a === 0 ? "0" : f1(a)) + "m";
  }
  function perHead(v, pre) { var a = Math.abs(v); return sign(v) + pre + (a < 10 && a !== 0 ? f1(a) : f0(a)); }
  function pctFmt(v) { var a = Math.abs(v); return sign(v) + (a !== 0 && a < 1 ? d3.format(".2f")(a) : f1(a)) + "%"; }
  function outKind(ctx) {
    ctx = ctx || {};
    var u = ctx.unit || unit;
    if (u === "gdp") return "pct";
    if (u === "per_capita" || ctx.perPerson) return u === "usd" ? "usd_pp" : "k_pp";
    return u === "usd" ? "usd_m" : "k_m";
  }
  // Format a raw (unconverted) value.
  function fmt(v, ctx) { return fmtOut(convert(v, ctx), ctx); }
  // Format a value already in the output unit.
  function fmtOut(c, ctx) {
    if (c == null || isNaN(c)) return "–";
    switch (outKind(ctx)) {
      case "pct": return pctFmt(c);
      case "k_pp": return perHead(c, "K");
      case "usd_pp": return perHead(c, "US$");
      case "usd_m": return money(c, "US$");
      default: return money(c, "K");
    }
  }
  fmt.out = fmtOut;
  fmt.num = function (v, ctx) {
    var c = convert(v, ctx);
    if (c == null) return "–";
    var k = outKind(ctx);
    return k === "pct" ? (Math.abs(c) < 1 ? d3.format(".2f")(c) : f1(c)) : k === "k_pp" || k === "usd_pp" ? f0(c) : f1(c);
  };
  function tick(ctx) {
    var k = outKind(ctx);
    return function (v) {
      if (k === "pct") return d3.format(Math.abs(v) < 1 && v !== 0 ? ".1f" : ".0f")(v) + "%";
      if (k === "k_pp" || k === "usd_pp") return (v < 0 ? "−" : "") + (k === "usd_pp" ? "US$" : "K") + d3.format(",.0f")(Math.abs(v));
      var pre = k === "usd_m" ? "US$" : "K", a = Math.abs(v);
      return v === 0 ? pre + "0" : (v < 0 ? "−" : "") + pre + (a >= 1000 ? d3.format(",.0f")(a / 1000) + "bn" : d3.format(",.0f")(a) + "m");
    };
  }
  function label(ctx) {
    ctx = ctx || {};
    var u = ctx.unit || unit, pp = ctx.perPerson;
    if (!U || u === "nominal") return pp ? "Kina per person, as printed (nominal)" : "Kina, as printed (nominal)";
    if (u === "real") return (pp ? "Kina per person" : "Kina") + " in 2027 prices (Treasury's GDP deflator, D31)";
    if (u === "gdp") return "Per cent of nominal GDP in the same year (Volume 1 Table 1)";
    if (u === "per_capita") return "Kina per person: " + (pop === "projected" ? "projected population (2011–2024 census growth, D32; sensitivity)" : "2024 Census count, " + d3.format(",")(U.pop.census) + " people");
    return "US dollars at US$" + U.fx.rate + " per kina" + (fxProvisional() ? " (provisional rate, awaiting author verification)" : "");
  }

  function notify() { listeners.slice().forEach(function (fn) { try { fn(unit); } catch (e) { if (window.console) console.error(e); } }); }
  function syncHash() {
    if (!K.router || !K.router.parse) return;
    var st = K.router.parse(location.hash), h = K.router.format(st);
    if (h !== location.hash && (location.hash || unit !== "nominal")) { try { history.replaceState(null, "", h); } catch (e) { /* ignore */ } }
  }
  function set(id, opt) {
    opt = opt || {};
    if (IDS.indexOf(id) < 0 || !U) return false;
    var changed = id !== unit;
    unit = id;
    if (opt.pop === "projected" || opt.pop === "census") { changed = changed || opt.pop !== pop; pop = opt.pop; }
    syncUi();
    if (!opt.silent) syncHash();
    if (changed) notify();
    return true;
  }

  /* ------------------------------------------------------------------ the top-bar selector */
  var btn, panel, popRow, warn, note;
  function syncUi() {
    document.body.setAttribute("data-unit", unit);
    if (!btn) return;
    var u = LIST[IDS.indexOf(unit)];
    btn.querySelector(".un-cur").textContent = u.short;
    btn.classList.toggle("on", unit !== "nominal");
    panel.querySelectorAll("input[name=un-unit]").forEach(function (r) { r.checked = r.value === unit; });
    panel.querySelectorAll("input[name=un-pop]").forEach(function (r) { r.checked = r.value === pop; });
    popRow.hidden = unit !== "per_capita";
    warn.hidden = !(unit === "usd" && fxProvisional());
    note.textContent = label();
    var ex = document.getElementById("explore-unit-note");
    if (ex) ex.hidden = unit === "nominal";
  }
  function build() {
    var slot = document.getElementById("slot-units");
    if (!slot || !U) return;
    slot.removeAttribute("aria-hidden");
    slot.classList.add("filled");
    slot.innerHTML =
      '<button type="button" class="tb-units" aria-expanded="false" aria-controls="units-panel" title="Units for charts">' +
      '<span class="un-k">Units</span> <span class="un-cur"></span><svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>' +
      '<div class="units-panel" id="units-panel" role="dialog" aria-label="Units for charts" hidden>' +
      '<fieldset><legend>Show amounts as</legend>' + LIST.map(function (u) {
        return '<label><input type="radio" name="un-unit" value="' + u.id + '"> ' + u.label + "</label>";
      }).join("") + "</fieldset>" +
      '<fieldset class="un-pop" hidden><legend>Population</legend>' +
      '<label><input type="radio" name="un-pop" value="census"> 2024 Census (' + d3.format(",")(U.pop.census) + ")</label>" +
      '<label><input type="radio" name="un-pop" value="projected"> 2027 projection (' + d3.format(".1f")(U.pop.projected_2027 / 1e6) + ' million, <a href="#audit/d-D32">D32</a>)</label>' +
      '<p class="un-small">The census count is the default. Spending is for 2027, three years after census night, so per-person figures on the census count are biased upwards; the projection (2011–2024 growth, ' +
      d3.format(".2f")(100 * U.pop.growth) + "% a year) shows by how much." + (U.pop.status_2011 === "needs_author_verification" ? " The 2011 count awaits the author's verification." : "") + "</p></fieldset>" +
      '<p class="un-warn" hidden><strong>Provisional rate.</strong> The kina/US$ rate (' + U.fx.rate + ") is a placeholder awaiting the author's check against Treasury or Bank of PNG figures.</p>" +
      '<p class="un-note" aria-live="polite"></p>' +
      '<p class="un-small">Charts that are already shares or ratios stay as they are and say so. Tables, the explorer and the text keep kina as printed. <a href="data/source/external_context.csv">Denominators (CSV)</a></p></div>';
    btn = slot.querySelector(".tb-units");
    panel = slot.querySelector(".units-panel");
    popRow = slot.querySelector(".un-pop");
    warn = slot.querySelector(".un-warn");
    note = slot.querySelector(".un-note");
    function open(o) {
      panel.hidden = !o; btn.setAttribute("aria-expanded", o);
      if (o) { var c = panel.querySelector("input:checked"); if (c) c.focus(); }
    }
    btn.addEventListener("click", function () { open(panel.hidden); });
    panel.addEventListener("change", function (e) {
      if (e.target.name === "un-unit") set(e.target.value);
      if (e.target.name === "un-pop") set(unit, { pop: e.target.value });
    });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); open(false); btn.focus(); } });
    document.addEventListener("click", function (e) { if (!panel.hidden && !slot.contains(e.target)) open(false); });
    syncUi();
  }

  /* ------------------------------------------------------------------ "native units" badge on a figure card */
  function native(card, reason) {
    if (!card) return;
    var b = card.querySelector(".unit-badge");
    if (!reason || unit === "nominal") { if (b) b.hidden = true; return; }
    if (!b) {
      b = document.createElement("p");
      b.className = "unit-badge";
      b.setAttribute("role", "note");
      var host = card.querySelector(".fc-body") || card;
      var anchor = host.querySelector("figure.chart");
      host.insertBefore(b, anchor || host.firstChild);
    }
    b.hidden = false;
    b.innerHTML = '<span aria-hidden="true">ⓘ</span> Shown in its own units: ' + reason;
  }

  K.units = {
    list: LIST, current: function () { return unit; }, set: set, onChange: function (fn) { listeners.push(fn); },
    popBase: function () { return pop; }, setPopBase: function (b) { return set(unit, { pop: b }); },
    convert: convert, fmt: fmt, factor: function (ctx) { return convert(1, ctx); }, tick: tick, label: label, native: native,
    provisional: fxProvisional, data: U,
    // The hash parameters the router adds (only when not the defaults).
    params: function () { var p = {}; if (unit !== "nominal") p.unit = unit; if (unit === "per_capita" && pop === "projected") p.pop = "projected"; return p; },
    fromParams: function (p) { if (p && IDS.indexOf(p.unit) >= 0) set(p.unit, { silent: true, pop: p.pop === "projected" ? "projected" : "census" }); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
  document.body && document.body.setAttribute("data-unit", unit);
})();
