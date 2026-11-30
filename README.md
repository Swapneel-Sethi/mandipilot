# MandiPilot

MandiPilot is a farmer market decision and allocation engine built around SIH26132, Strengthening Market Linkages and Price Discovery for Farmers.

## Core problem

Farmers and FPOs can see individual prices, but the best selling decision depends on the full net realization after transport, storage, quality limits, buyer capacity and timing.

MandiPilot treats produce as structured lots and calculates where each lot should go to maximize total net farmer realization under destination capacity and quality constraints.

## What the demo proves

1. Load a set of farmer lots.
2. Load market or buyer options.
3. Calculate the current manual allocation.
4. Run the capacity constrained allocation engine.
5. Compare current realization with optimized realization.
6. Explain every lot decision.
7. Review the market inputs and constraints.
8. Export the recommended allocation as CSV.

## Important data note

The bundled demo market values and farmer lots are synthetic examples for local testing. They are not claimed to be live mandi prices.

For a judging deployment, replace the seeded market snapshot with a dated export from the Open Government Data Platform or another verified source, and record the source date inside the application.

## Local run

Requirements: Node.js 20 or newer.

```text
cd web
npm install
npm run dev
```

Open http://localhost:3000

For a production style local check:

```text
npm run build
npm start
```

## Localhost automation

A Windows PowerShell helper is included as `START_LOCALHOST.ps1`.

## Project structure

```text
web/
  app/
    api/optimize/route.ts
    globals.css
    layout.tsx
    page.tsx
  lib/
    optimizer.ts
    demoData.ts
    csv.ts
    types.ts
engine/
  app/main.py
  data/rules.json
  requirements.txt
DESIGN.md
LOCALHOST_PROMPT.md
START_LOCALHOST.ps1
```

## Optimization model

The prototype assumes lots can be split across destinations. For each feasible lot and destination pair it calculates net realization per kilogram:

```text
sale price
minus transport cost
minus storage cost
minus other destination cost
```

The engine then allocates available quantity to the highest net value feasible destination while respecting destination capacity and quality requirements. Because the prototype uses divisible lots and a linear objective, the greedy capacity allocation is optimal for this simplified model.

The product is deliberately explicit about its model assumptions. Production use would add live logistics costs, route data, payment risk, time windows, perishability curves and more detailed contract constraints.

## Visual system

The UI follows the Linear design source from OpenDesignMD. See `DESIGN.md`.
