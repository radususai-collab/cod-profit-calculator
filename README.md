# COD Profit Calculator

A small web tool for **cash-on-delivery (COD) online stores**. It shows the real profit per order after refused parcels, courier costs, VAT and ad spend, plus the maximum CPA (break-even CPA) a product can afford.

Built for the Year 4 **Minor Digital Skills (0403EE)** project as a useful extra for my own e-commerce business, where 30–50% of COD parcels can be refused at the door.

## Problem
Ad platforms count an order when it is placed. With cash on delivery, a big share of those orders is never paid, but the courier and the ad are still paid. Dashboard ROAS therefore looks better than reality, and products get scaled while they lose money.

## What it does (main user action)
1. Enter price, product cost, courier and packing cost, refusal rate and CPA.
2. Press **Calculate**.
3. Get: profit per order after ads, break-even CPA, break-even ROAS, your ROAS on collected cash, the maximum refusal rate at your CPA, and a table with the same product at refusal rates from 20% to 50%.
4. Share the scenario as a link or download it as CSV.

All calculations run in the browser (`calc.js`). Nothing is sent to a server.

## Formulas (per order placed)
- Net revenue = (price + shipping charged) ÷ (1 + VAT) − cash collection fee
- Profit before ads = delivered share × (net revenue − product cost) − courier − packing − damaged returns
- Break-even CPA = profit before ads
- Profit after ads = profit before ads − CPA
- Break-even ROAS = delivered cash ÷ break-even CPA

## Verification
- `tests.html` runs 11 calculation tests in the browser (simple case, 50% refusals, VAT, damaged returns, profit = 0 at max refusal, invalid input, monotonic scenarios). Current result: **11 passed, 0 failed**.
- Manual test of the main action: default values → Calculate → result card, scenario table, share link and CSV download work on desktop and mobile.

## Analytics
Google Analytics 4 is loaded from `analytics.js`. Custom events: `calculate`, `share_link`, `export_csv`, `reset`, `hero_cta`.

## Tech
Plain HTML, CSS and JavaScript, no build step. Deployed on Vercel from this GitHub repository.

## Run locally
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000 (tests at /tests.html).
