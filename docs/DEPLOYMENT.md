# Live deployment and maintenance

**Status, 2026-12-13:** The public customer and dedicated demo administrator flows are running on Vercel, Railway, and persistent Railway MySQL. Desktop/mobile browser checks passed for both login options, credential autofill and copying, administrator create/edit/delete/add-seats, and customer access. Live API checks passed for baseline protection, duplicate event codes, customer authorization, health, and cleanup. Earlier customer booking and cancellation checks remain valid; no paid hosting was activated.

| Component | Production location | Observed result |
| --- | --- | --- |
| React frontend | <https://event-ticket-booking-system-rosy.vercel.app> | Production Vercel alias publicly accessible; desktop/mobile customer and administrator browser journeys passed. |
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
| `PUBLIC_DEMO_ADMIN_ENABLED` | `true` only for the fictional public demonstration service; seeds the dedicated public admin and enables its write safeguards. |
| `CORS_ORIGIN` | `https://event-ticket-booking-system-rosy.vercel.app` exactly, without a trailing slash. |

The backend runs all three TypeORM migrations before listening. The cloud MySQL viewer showed the `users`, `events`, `bookings`, and `migrations` tables, with `CreateUsers20261211000000`, `CreateEvents20261211000001`, and `CreateBookings20261211000002` recorded. `GET /health` queries MySQL, and the five seeded events and customer booking demonstrate usable migrated tables. The private administrator still uses the owner-held Railway secret; the **separate public account** uses intentionally published assessment credentials. Seeding creates both administrators and five fictional upcoming events if absent. It does not reset edited events, booked seats, or stored password hashes on restart. Public registration always assigns `customer`.

## Public demonstration access and safeguards

Open <https://event-ticket-booking-system-rosy.vercel.app>, choose **Admin Login**, and click **Use Demo Credentials**. The credentials shown on that page are deliberately public: `demo.admin@evently.example` / `EventlyDemoAdmin2026!`. The selected login card does not grant an API role; the backend validates the account and its JWT. The owner's private administrator password, JWT secret, MySQL password, and hosting credentials are not displayed or committed.

This Railway project contains only fictional demonstration data. The public administrator can create events with `PLAY-` codes and edit, add seats to, or delete **unbooked** `PLAY-` events. Seeded events and all events with bookings are read-only to this account; normal private administrator rules remain unchanged. The server limits public demo mutations to 30 per 15 minutes and caps the `PLAY-` pool at 20 events. These safeguards are enforced by the API, including when a request bypasses the React interface.

To reset disposable demo fixtures, run the built backend's `npm run demo:reset -- --dry-run` first, then `npm run demo:reset -- --apply` in the configured demo environment. The command requires `PUBLIC_DEMO_ADMIN_ENABLED=true`, locks candidate event rows, and deletes only unbooked `PLAY-` events. It leaves baseline events, user accounts, and all bookings in place. If all 20 demo events have bookings, operator review is required; the reset will not remove customer history.

Vercel Production has `VITE_API_BASE_URL=https://event-ticket-booking-system-production-bd7eb5cd.up.railway.app/api` as a public build configuration value. `frontend/vercel.json` handles SPA navigation. Vite embeds the API URL during the production build, so a changed API domain requires a new Vercel deployment. The production alias was publicly accessible in Chrome. The CLI deployment also reported authentication protection for its unique immutable URL; the public production alias was checked separately and opened without a Vercel sign-in.

## Verification completed

- Railway deployed merge commit `35065ac` (PR #19) and then activated `PUBLIC_DEMO_ADMIN_ENABLED=true` with a successful redeployment. Its API and MySQL services showed Online; the latest deployment showed Active and successful health checks. The frontend was redeployed after PR #20 at production alias <https://event-ticket-booking-system-rosy.vercel.app>.
- Public HTTPS `/health` returned `200 {"status":"ok"}`. A live request from the Vercel origin received the exact `Access-Control-Allow-Origin` header.
- A synthetic customer registered and logged in; the API returned five upcoming events and search found the selected event. A zero-ticket booking returned 400. A valid booking returned 201 and reduced available seats by one. Booking history contained it; cancellation returned 200 and restored the seat count; a repeat cancellation returned 409. A customer admin request returned 403 and an unauthenticated event request returned 401.
- In the public Vercel page, the same synthetic customer logged in, searched events, booked a ticket, saw it in My Bookings, confirmed cancellation, and saw its status become `CANCELLED`.
- Chrome's iPhone 16 emulation at 393 × 852 rendered the live booking history and event search in stacked mobile columns without visible horizontal clipping.
- After PR #17 redeployed, the synthetic customer's login and booking history still worked and both cancelled booking records remained, verifying persistence across the cloud redeployment.
- Public API smoke: the published demo account logged in with the `admin` role. Editing, deleting, and adding seats to a seeded event each returned 403. A unique `PLAY-` event was created (201), duplicate code rejected (409), edited (200), given four seats (200), and deleted (204). A customer event-creation request returned 403. The test event was absent afterward and the seeded event remained.
- Public desktop and 393 × 852 mobile Chrome: both login choices, customer login, admin credential display/copy/autofill, admin login, event creation/editing/seat addition/deletion, and cleanup passed. Four clean login screenshots were captured from the public alias.
- Local final rerun: 167 backend, 20 frontend, four browser tests; backend and frontend builds passed. See [executed test report](TEST_REPORT.md).

The private owner-held administrator account was not used for public testing and its credential remains protected. The public demo account supplies evaluator access without that secret.

## Cost and keeping the demo at ₹0

At the final live verification, Railway showed **$4.99 of trial credit remaining** and no billed charge; the observed hosting cost remained **₹0**. This balance can change with use.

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
