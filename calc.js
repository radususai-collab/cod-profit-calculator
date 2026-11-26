// Pure calculation logic for the cash-on-delivery (COD) profit calculator.
// No DOM access here, so the same file runs in the page and in tests.html.
(function (root) {
  "use strict";

  const DEFAULTS = {
    price: 99.99,        // price the customer pays for the product (incl. VAT)
    shippingCharged: 0,  // shipping fee charged to the customer (incl. VAT)
    vat: 21,             // VAT %, used to get net revenue
    cogs: 22,            // product cost per order (excl. VAT)
    courier: 15.4,       // courier cost per parcel, paid for delivered AND refused parcels
    fulfillment: 2.7,    // packing / warehouse cost per parcel
    codFee: 1,           // cash collection fee % on delivered parcels
    refusal: 35,         // % of shipped parcels refused / not picked up
    damaged: 2.5,        // % of returned products that cannot be resold
    cpa: 18              // ad cost per order placed
  };

  function num(v, fallback) {
    const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : v;
    return Number.isFinite(n) ? n : fallback;
  }

  function clean(input) {
    const o = {};
    for (const k of Object.keys(DEFAULTS)) o[k] = num(input && input[k], DEFAULTS[k]);
    o.refusal = Math.min(Math.max(o.refusal, 0), 100);
    o.damaged = Math.min(Math.max(o.damaged, 0), 100);
    o.vat = Math.max(o.vat, 0);
    return o;
  }

  // Everything is per order placed (= per parcel shipped).
  function calculate(input) {
    const i = clean(input);
    const delivered = 1 - i.refusal / 100;
    const refused = i.refusal / 100;
    const grossCash = i.price + i.shippingCharged;            // cash collected on a delivered parcel
    const netRevenue = grossCash / (1 + i.vat / 100);          // revenue after VAT
    const codFee = grossCash * i.codFee / 100;

    const perDelivered = netRevenue - i.cogs - codFee;         // margin on one delivered parcel (before courier/ads)
    const lostStock = refused * (i.damaged / 100) * i.cogs;    // refused products that come back broken
    const fixedPerParcel = i.courier + i.fulfillment;          // paid on every shipped parcel

    const contribution = delivered * perDelivered - fixedPerParcel - lostStock; // profit per order BEFORE ads
    const profit = contribution - i.cpa;                        // profit per order AFTER ads
    const breakEvenCpa = Math.max(contribution, 0);
    const breakEvenRoas = breakEvenCpa > 0 ? (delivered * grossCash) / breakEvenCpa : Infinity;
    const actualRoas = i.cpa > 0 ? (delivered * grossCash) / i.cpa : Infinity;

    // Refusal rate at which this CPA stops being profitable.
    // contribution(r) - cpa = 0  ->  (1-r)*perDelivered - fixed - r*dmg*cogs - cpa = 0
    const dmg = (i.damaged / 100) * i.cogs;
    const denom = perDelivered + dmg;
    let maxRefusal = denom > 0 ? (perDelivered - fixedPerParcel - i.cpa) / denom : 0;
    maxRefusal = Math.min(Math.max(maxRefusal, 0), 1);

    return {
      input: i,
      deliveredShare: delivered,
      netRevenue: round(netRevenue),
      marginPerDelivered: round(perDelivered),
      contributionPerOrder: round(contribution),
      profitPerOrder: round(profit),
      breakEvenCpa: round(breakEvenCpa),
      breakEvenRoas: round(breakEvenRoas),
      actualRoas: round(actualRoas),
      maxRefusalForCpa: round(maxRefusal * 100),
      verdict: profit > 0.005 ? "profit" : profit < -0.005 ? "loss" : "break-even"
    };
  }

  // Same inputs, different refusal rates: shows how sensitive the product is.
  function scenarios(input, rates) {
    return (rates || [20, 25, 30, 35, 40, 45, 50]).map(function (r) {
      const res = calculate(Object.assign({}, input, { refusal: r }));
      return { refusal: r, breakEvenCpa: res.breakEvenCpa, profitPerOrder: res.profitPerOrder };
    });
  }

  function round(x) {
    if (!Number.isFinite(x)) return x;
    return Math.round(x * 100) / 100;
  }

  const api = { DEFAULTS: DEFAULTS, calculate: calculate, scenarios: scenarios, clean: clean };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CodCalc = api;
})(this);
