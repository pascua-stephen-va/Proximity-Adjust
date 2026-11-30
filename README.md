# Proximity Adjust (Beta)

Internal financial adjustment and settlement calculator for **Proximity Outsourcing** operations. Built for fast, auditable computations across contract cancellations, retainer prorations, active account credits, and billable overtime.

**Live Beta URL:** [https://proximity-adjust-beta.webvi.be](https://proximity-adjust-beta.webvi.be)

---

## Core Modules

1. **Cancellation Tie-Up** — Calculates daily working-day pro-rates (28-day / 20 working days or 30-day / 22 working days, plus custom overrides), earned usage, gross unused balance, processing fees, credits on file, and final refund or balance due.
2. **Plan Proration (Upgrade / Downgrade)** — Computes remaining unused credit from a prior plan, applies it toward a new plan one-time adjustment (or downgrade credit), and derives the forward coverage window and next recurring billing date.
3. **Active Account Credit / Refund** — Calculates day- or hour-based adjustments using Full-Time (8h) or Part-Time (4h) shift rates for either invoice credit balance or direct cash refund.
4. **Overtime (OT) Settlement** — Derives base hourly rates from retainer plans and computes Regular OT (150% standard or 100% legacy straight-time) and Holiday OT (200%).

## Features

- **Live Audit Breakdown:** Line-by-line transparent computation table with tabular numeric alignment.
- **Client Tie-Up Message Preview & Copy:** Preview, customize, and copy ready-to-send client explanations for every mode.
- **Input & Date Validation:** Inline warnings when coverage dates, effective dates, or fees conflict.
- **Scenario Matrix & Custom Saves:** Includes verified operational benchmarks, local saving of custom scenarios, and bulk `.xlsx` / `.csv` import & export.
- **Single-Calculation Excel Export:** Download a formatted multi-sheet `.xlsx` audit workbook for any active calculation.
- **Beta Access Gate & Inactivity Lock:** Session login screen with a 5-minute inactivity timeout (30-second countdown warning) that preserves in-progress inputs.

---

## Local Development

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start local development server (http://localhost:3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build production bundle (outputs to ./dist)
npm run build
```

---

## GitHub Pages Deployment

This repository includes an automated GitHub Actions workflow at `.github/workflows/deploy.yml` that builds and deploys `./dist` on every push to `main`.

### One-Time Repository Setup

1. Push this repository to GitHub with `main` as the default branch.
2. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. Configure your DNS provider for `webvi.be`:
   - **Record Type:** `CNAME`
   - **Host / Name:** `proximity-adjust-beta`
   - **Target / Value:** `<your-github-username>.github.io`
4. `public/CNAME` is already configured with `proximity-adjust-beta.webvi.be` and is automatically copied into `./dist` on build.
5. Once DNS propagates, enable **Enforce HTTPS** under **Settings → Pages**.

### Search Engine Privacy

Because this is an internal beta tool, search indexing is disabled via both `public/robots.txt` (`Disallow: /`) and `<meta name="robots" content="noindex, nofollow" />` in `index.html`.
