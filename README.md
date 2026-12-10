# Monthly Batch Investment Platform (MVP)

Next.js (App Router) + MongoDB (Mongoose) + Tailwind + shadcn/ui. No Docker.

## Run
1. Have MongoDB running (local `mongod` or an Atlas URI) and edit `.env.local`:
   `MONGODB_URI`, `AUTH_SECRET` (long random string), `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
2. `npm install`
3. `npm run seed`   (creates the admin + indexes; safe to re-run)
4. `npm run dev`    -> http://localhost:3000

## Tests
- `npm test`  : financial formulas (SRS examples, rounding, allocation)
- `npm run e2e` : full API test on a temporary in-memory MongoDB (needs `npx next build` first)

## Decisions implemented
- Batch stays open until Admin closes it manually; Completed = read-only, can be reopened; unsold stock allowed at close.
- Units editable while batch is Active. Members see all members' contributions in their batch.
- Purchases/sales are corrected by editing (no delete). Quantity of a sold purchase cannot change.
- Batches may be created with any start date. Money is stored as integer paisa; commission 0.45% and
  P/L split rounded half-up to 2 decimals, with leftover paisa allocated so member shares sum exactly.
- Invitations: link is shown to Admin once (copy & send); no email sending in the MVP. Valid 7 days.
