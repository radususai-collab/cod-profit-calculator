// UI for the COD profit calculator: reads the form, renders results,
// keeps inputs in the URL (shareable) and sends GA4 events.
(function () {
  "use strict";
  const C = window.CodCalc;
  const form = document.getElementById("calc-form");
  const result = document.getElementById("result");
  const fields = Object.keys(C.DEFAULTS);
  const currency = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  }

  function readForm() {
    const o = {};
    fields.forEach(function (k) { o[k] = form.elements[k].value; });
    return o;
  }

  function fillForm(values) {
    fields.forEach(function (k) { form.elements[k].value = values[k]; });
  }

  function fromUrl() {
    const p = new URLSearchParams(location.search);
    const o = Object.assign({}, C.DEFAULTS);
    let found = false;
    fields.forEach(function (k) { if (p.has(k)) { o[k] = p.get(k); found = true; } });
    return { values: C.clean(o), found: found };
  }

  function shareUrl(values) {
    const p = new URLSearchParams();
    fields.forEach(function (k) { p.set(k, values[k]); });
    return location.origin + location.pathname + "?" + p.toString() + "#calculator";
  }

  function money(x) { return Number.isFinite(x) ? currency.format(x) : "∞"; }
  function signed(x) { return (x > 0 ? "+" : "") + money(x); }

  function validate() {
    let ok = true;
    ["price", "cogs", "refusal", "cpa"].forEach(function (k) {
      const el = form.elements[k];
      const bad = el.value === "" || isNaN(parseFloat(el.value)) || parseFloat(el.value) < 0 ||
        (k === "refusal" && parseFloat(el.value) > 100);
      el.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) ok = false;
    });
    return ok;
  }

  let last = null;

  function render(fromUser) {
    if (!validate()) {
      result.hidden = true;
      return;
    }
    const values = C.clean(readForm());
    const r = C.calculate(values);
    last = { values: values, r: r, scen: C.scenarios(values) };

    const v = document.getElementById("verdict");
    v.className = "verdict " + r.verdict;
    v.textContent = r.verdict === "profit"
      ? "Profitable: you keep " + money(r.profitPerOrder) + " per order after ads."
      : r.verdict === "loss"
        ? "Losing money: " + money(-r.profitPerOrder) + " per order. Lower the CPA below " + money(r.breakEvenCpa) + " or the refusal rate below " + r.maxRefusalForCpa + "%."
        : "Exactly break-even at this CPA.";

    document.getElementById("r-profit").textContent = signed(r.profitPerOrder);
    document.getElementById("r-becpa").textContent = money(r.breakEvenCpa);
    document.getElementById("r-beroas").textContent = Number.isFinite(r.breakEvenRoas) ? r.breakEvenRoas.toFixed(2) : "not reachable";
    document.getElementById("r-roas").textContent = Number.isFinite(r.actualRoas) ? r.actualRoas.toFixed(2) : "–";
    document.getElementById("r-contrib").textContent = money(r.contributionPerOrder);
    document.getElementById("r-maxref").textContent = r.maxRefusalForCpa + "%";

    const tbody = document.querySelector("#scen tbody");
    tbody.innerHTML = "";
    last.scen.forEach(function (s) {
      const tr = document.createElement("tr");
      if (Math.abs(s.refusal - values.refusal) < 0.01) tr.className = "current";
      tr.innerHTML = "<td>" + s.refusal + "%</td><td>" + money(s.breakEvenCpa) + "</td><td class='" +
        (s.profitPerOrder >= 0 ? "pos" : "neg") + "'>" + signed(s.profitPerOrder) + "</td>";
      tbody.appendChild(tr);
    });

    result.hidden = false;
    history.replaceState(null, "", shareUrl(values).replace(location.origin, ""));
    if (fromUser) {
      track("calculate", { verdict: r.verdict, refusal_rate: values.refusal });
      result.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    setTimeout(function () { t.textContent = ""; }, 2500);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); render(true); });
  form.addEventListener("input", function () { if (!result.hidden) render(false); });

  document.getElementById("reset-btn").addEventListener("click", function () {
    fillForm(C.DEFAULTS);
    render(false);
    track("reset");
  });

  document.getElementById("share-btn").addEventListener("click", function () {
    if (!last) return;
    const url = shareUrl(last.values);
    const done = function () { toast("Link copied"); track("share_link"); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt("Copy this link:", url); });
    else prompt("Copy this link:", url);
  });

  document.getElementById("csv-btn").addEventListener("click", function () {
    if (!last) return;
    const rows = [["field", "value"]];
    fields.forEach(function (k) { rows.push([k, last.values[k]]); });
    rows.push(["profit_per_order", last.r.profitPerOrder], ["break_even_cpa", last.r.breakEvenCpa],
      ["break_even_roas", last.r.breakEvenRoas], ["max_refusal_at_cpa", last.r.maxRefusalForCpa]);
    rows.push([], ["refusal_%", "break_even_cpa", "profit_per_order"]);
    last.scen.forEach(function (s) { rows.push([s.refusal, s.breakEvenCpa, s.profitPerOrder]); });
    const blob = new Blob([rows.map(function (r) { return r.join(","); }).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cod-profit.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    track("export_csv");
  });

  document.querySelectorAll("[data-track]").forEach(function (el) {
    el.addEventListener("click", function () { track(el.getAttribute("data-track")); });
  });

  const start = fromUrl();
  fillForm(start.values);
  if (start.found) render(false);
})();
