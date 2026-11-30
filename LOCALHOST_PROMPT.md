# Localhost build and verification prompt

You are working inside the MandiPilot repository.

Goal: run the complete product locally so it can be reviewed before any GitHub or Vercel action.

1. Open a terminal at the repository root.
2. Confirm Node.js 20 or newer is available.
3. Run `cd web`.
4. Run `npm install`.
5. Run `npm run build` and fix any build errors before continuing.
6. Run `npm run dev -- --hostname 127.0.0.1 --port 3000`.
7. Open http://127.0.0.1:3000 in a browser.
8. Click Load demo data.
9. Confirm the overview shows inventory, current value, optimized value, uplift and unresolved quantity.
10. Open the Optimizer view and run optimization.
11. Confirm allocation rows appear and each row has a destination, net realization and explanation.
12. Confirm a market capacity constraint can be seen in the result.
13. Open the Markets view and verify market prices, capacity, quality and net value columns.
14. Export the optimized allocation CSV and confirm that the downloaded file contains the allocation rows.
15. Use the Import lots action and import a CSV with the columns `lot_id,farmer_name,crop,quantity_kg,grade,origin,current_destination_id`.
16. Run optimization again after import.
17. Confirm the Audit view shows the optimization timestamp, model assumptions, input counts and data source note.
18. Confirm no page requires an external API or secret key for the seeded demo.
19. Confirm the UI follows `DESIGN.md` and contains no generic green gradient dashboard styling.
20. Keep the repository unchanged after verification unless a real build error requires a fix.

Do not push to GitHub.
Do not deploy to Vercel.
Do not change the selected UI reference.
