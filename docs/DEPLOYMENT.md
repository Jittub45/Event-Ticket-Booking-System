# Live deployment and maintenance

**Status, 2026-12-13:** The public customer demo is running on Vercel, Railway, and persistent Railway MySQL. Customer registration, login, search, booking, history, cancellation, seat restoration, mobile layout, HTTPS, and exact-origin CORS passed live checks. The administrator account was seeded, but its live login and management flows remain unverified because its password is held only in Railway protected variables. Do not describe the entire deployment as fully verified until that check passes.

| Component | Production location | Observed result |
| --- | --- | --- |
| React frontend | <https://event-ticket-booking-system-rosy.vercel.app> | Production Vercel build ready; public browser login and customer workflow passed. |
| Express REST API | <https://event-ticket-booking-system-production-bd7eb5cd.up.railway.app> | Railway deployment active; public `GET /health` returned `200 {"status":"ok"}`. |
| MySQL | Railway MySQL, private service with `mysql-volume` | Migration history contains all three TypeORM migrations. Five fictional events and customer bookings persisted across deployment. |

The GitHub repository remains private. Vercel was deployed through the authenticated CLI from `frontend/`; its GitHub integration was not granted repository access. The backend is connected to private GitHub `main` through Railway. PR #16 fixed Railway's private MySQL authentication handshake after a failing regression test. The first deployment failed with `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`; the fixed deployment passed its health check.

## Configuration

Railway API service: repository root `/backend`; build `npm ci && npm run build`; start `npm run start:deploy`; health path `/health`. Railway injects `PORT`. The API service and MySQL service are in one project and communicate over Railway's [encrypted private network](https://docs.railway.com/networking/private-networking/how-it-works). No public MySQL TCP proxy was enabled. Native MySQL TLS is not configured for this internal link; a future external database would need its provider's TLS configuration and trusted CA.

| Railway API variable | Configuration |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | References to the MySQL service's `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` variables. |
| `JWT_SECRET`, `DEMO_ADMIN_PASSWORD` | Owner-entered protected values; never printed or committed. |
| `DEMO_ADMIN_EMAIL` | Dedicated fictional administrator address. |
| `RUN_MIGRATIONS`, `SEED_DEMO` | `true` at startup. |
| `CORS_ORIGIN` | `https://event-ticket-booking-system-rosy.vercel.app` exactly, without a trailing slash. |

The backend runs all three TypeORM migrations before listening. The cloud MySQL viewer showed the `users`, `events`, `bookings`, and `migrations` tables, with `CreateUsers20261211000000`, `CreateEvents20261211000001`, and `CreateBookings20261211000002` recorded. `GET /health` queries MySQL, and the five seeded events and customer booking demonstrate usable migrated tables. The `users` table showed the fictional demonstration administrator with role `admin`. Seeding creates an administrator and five upcoming fictional events if absent. It does not reset edited events, booked seats, or stored password hashes on restart. Public registration always assigns `customer`.

Vercel Production has `VITE_API_BASE_URL=https://event-ticket-booking-system-production-bd7eb5cd.up.railway.app/api` as a public build configuration value. `frontend/vercel.json` handles SPA navigation. Vite embeds the API URL during the production build, so a changed API domain requires a new Vercel deployment. The production alias was publicly accessible in Chrome. The CLI deployment also reported authentication protection for its unique immutable URL; the public production alias was checked separately and opened without a Vercel sign-in.

## Verification completed

- Railway deployed merge commit `4177f99` (PR #16), then merge commit `761c554` (PR #17). Its API and MySQL services showed Online; the latest deployment showed Active and successful health checks.
- Public HTTPS `/health` returned `200 {"status":"ok"}`. A live request from the Vercel origin received the exact `Access-Control-Allow-Origin` header.
- A synthetic customer registered and logged in; the API returned five upcoming events and search found the selected event. A zero-ticket booking returned 400. A valid booking returned 201 and reduced available seats by one. Booking history contained it; cancellation returned 200 and restored the seat count; a repeat cancellation returned 409. A customer admin request returned 403 and an unauthenticated event request returned 401.
- In the public Vercel page, the same synthetic customer logged in, searched events, booked a ticket, saw it in My Bookings, confirmed cancellation, and saw its status become `CANCELLED`.
- Chrome's iPhone 16 emulation at 393 × 852 rendered the live booking history and event search in stacked mobile columns without visible horizontal clipping.
- After PR #17 redeployed, the synthetic customer's login and booking history still worked and both cancelled booking records remained, verifying persistence across the cloud redeployment.
- Local final rerun: 160 backend, 13 frontend, four browser tests; backend and frontend builds and backend test TypeScript passed. See [executed test report](TEST_REPORT.md).

**Still open:** direct live administrator login and create/edit/delete/add-seats browser/API smoke. Local isolated-MySQL suites already exercise these flows. The owner must use the Railway-held demonstration password to log in to the public frontend and hand control back for the live admin browser check. Do not send the password in chat or commit it. The account was created by the seed path, but this alone does not prove that its unknown password can log in.

## Cost and keeping the demo at ₹0

Observed hosting charge: **₹0**. Railway's dashboard showed a **30-day Trial with $5.00 remaining** when the services were configured; Vercel is on its no-cost personal Hobby project. The trial credit is one-time. [Railway Free plan documentation](https://docs.railway.com/pricing/free-plan) says the owner must switch to the $0 Free plan when Trial ends and redeploy. Its monthly usage credit, one-project/three-service and 0.5 GB volume limits, idle sleep, and cold starts mean continuing availability is conditional on usage remaining within the credit. Railway warns that Trial volumes can be deleted 30 days after credit expiry, so preserve the fictional demo data or export it before then. Do not add a payment method or select Railway Hobby/Vercel Pro without the owner's approval.

The [GitHub Student Developer Pack](https://education.github.com/pack) lists cloud credits for eligible students, but this account's eligibility and unclaimed benefits were not verified. They are unnecessary for the current trial and Free-plan path. No provider has guaranteed permanent always-on hosting at ₹0. Monitor Railway usage, switch to Free before the trial ends, and redeploy. If monthly credit is insufficient, the demo may stop until the next period; ask the owner before any paid alternative.

## Operations

1. Keep `JWT_SECRET`, database references, and the admin password in Railway protected variables. Rotate a secret only if it is disclosed. Do not copy a database URL or password into Vercel, Git, screenshots, or browser storage.
2. Keep MySQL on Railway private networking. The Node MySQL driver permits RSA public-key retrieval only for loopback and `*.railway.internal` hosts. If moving to an external database, configure its TLS and revisit the connection policy.
3. Check Railway deployment health and usage periodically. `GET /health` checks the database; a green platform status alone is insufficient.
4. With `RUN_MIGRATIONS=true`, each start checks for pending migrations. `synchronize` is disabled. Back up the persistent volume before a destructive database change.
5. To redeploy the frontend without GitHub integration, from `frontend/` run the linked Vercel CLI's `deploy --prod --yes` after checking its Production `VITE_API_BASE_URL`. Recheck CORS and the public alias after every domain change.
6. Only fictional accounts and event details belong in this demonstration service. Public test accounts can create lasting bookings, so monitor available seats and abuse.

No assessment submission has been made. The Git bundle remains provisional while mandatory personal confirmations and ChatGPT exports are outstanding.
