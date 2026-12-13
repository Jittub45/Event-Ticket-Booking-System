# Live deployment plan and operating notes

**Status (2026-12-13): prepared and locally rehearsed; no public deployment has been verified.** The optional live-demo requirement remains open until public URLs pass real browser and database checks. No paid plan or subscription has been activated. Actual hosting spend so far: **₹0**.

The owner's authenticated Vercel personal scope now contains an empty project named `event-ticket-booking-system`, linked locally from `frontend/`. It has **no production deployment**. Vercel could not connect the private GitHub repository because its GitHub integration lacks repository access. The repository remains private. The owner can grant that single-repository access in the Vercel GitHub integration, or the frontend can be uploaded from the linked local directory with the Vercel CLI once a verified API URL is available. The CLI login and project creation did not activate a paid plan.

The owner also signed in to Railway. A new project and its MySQL service with a persistent volume were created; Railway reported the database **Online**. The workspace currently displays a **30-day Trial with $5.00 remaining**. The owner authorized the Railway GitHub App for this private repository, and an API service was attached to `main`. Its `/backend` root, `npm ci && npm run build`, `npm run start:deploy`, `/health` check, private MySQL references, migration and seed flags, and public-domain generation have been staged. **Two authentication secrets still require the owner's private entry before deployment.** No public API URL or live database workflow has yet been verified. No paid plan was selected.

## Hosting choice and cost boundary

| Part | Planned provider | Reason and current limit |
| --- | --- | --- |
| React/Vite frontend | [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Free personal, non-commercial project hosting with HTTPS. Use the owner's personal scope for the private GitHub repository. |
| Express API | [Railway Free](https://railway.com/pricing) | Free plan includes a monthly usage credit and no payment card requirement. Its services sleep when idle; cold starts and credit exhaustion can interrupt the demo. |
| Persistent MySQL | [Railway MySQL](https://docs.railway.com/databases/mysql) in the same Free project | One private MySQL service with a volume; no public database TCP proxy. The API uses Railway's internal host and reference variables. |

Railway announced **$5 of monthly Free usage credit on 2026-12-04**, up from $1. The Free plan allows one project, three services, and up to 0.5 GB of volume storage. Usage, not a fixed monthly bill, consumes that credit; services can stop if the credit is exhausted. New accounts begin on a 30-day Trial with a **one-time** $5 grant. When the Trial ends, the owner must switch to the $0 Free plan and redeploy; the trial is not an automatic long-term hosting guarantee. Railway says stateful Trial volumes can be deleted 30 days after credit expiry, so back up the fictional demo data before that deadline. [Railway Free plan and Trial](https://docs.railway.com/pricing/free-plan), [Railway change announcement](https://railway.com/changelog/2026-12-04-free-plan-5-dollars).

The [GitHub Student Developer Pack](https://education.github.com/pack) currently lists $100 in Azure credit for eligible students aged 18+ and a Heroku credit of $13/month for 24 months. The account's eligibility and unclaimed benefits have **not** been verified. Neither benefit is required for the planned Railway/Vercel path. The former Aiven free MySQL option is [retired for new services](https://aiven.io/docs/products/mysql/howto/mysql-free-tier-migration-options), so it is not part of this plan. Render Free is a possible API fallback but [sleeps after 15 minutes and may suspend unusual external-database traffic](https://render.com/docs/free).

## What is ready in the repository

- `backend` builds to `dist` and `npm run start:deploy` starts it without a local `.env` file.
- With `RUN_MIGRATIONS=true`, startup applies the three existing TypeORM migrations before listening. The public `GET /health` probes MySQL and returns 200 only when ready.
- With `SEED_DEMO=true`, startup creates five fictional upcoming events and one dedicated administrator if absent. It does not reset existing seats, edit events, bookings, or password hashes on restarts. Public registration still grants only the customer role.
- `CORS_ORIGIN` accepts only the exact Vercel HTTPS origin for browser preflight and response headers. The frontend's `VITE_API_BASE_URL` points at the HTTPS Railway API's `/api` prefix. Local builds still default to `/api` and Vite's development proxy.
- `frontend/vercel.json` provides the Vite single-page-app fallback for direct links.

The production-style rehearsal created a **new isolated MySQL database**, applied migrations, started the API, verified health and CORS, logged in as the seeded admin, changed seats, registered a fictional customer, booked and cancelled, restarted, and verified that events, seats, and booking history persisted. The temporary database was removed. This is **local evidence**, not a claim of cloud deployment.

## Railway setup after account authorization

1. Use the already created Railway project and online MySQL service with its persistent volume. Leave the database **private**; do not enable a public TCP proxy. Put the API and MySQL in the same region. The workspace is currently on the no-card Trial and must be switched to the $0 Free plan when the Trial ends.
2. The API service is already attached to the existing **private** GitHub repository, branch `main`, with root directory `/backend`, build command `npm ci && npm run build`, start command `npm run start:deploy`, and health-check path `/health`. Railway injects `PORT`; the Express server already uses it. Railway's [monorepo](https://docs.railway.com/deployments/monorepo) and [health-check](https://docs.railway.com/deployments/healthchecks) documentation describe these settings.
3. The MySQL reference variables and nonsecret startup variables below are staged. The owner must privately enter `JWT_SECRET` and `DEMO_ADMIN_PASSWORD` in Railway's protected Variables UI before deploying. Use **reference variables** for the MySQL fields so no database secret is copied into Git:

   | Variable | Value or source |
   | --- | --- |
   | `DB_HOST` | MySQL service `MYSQLHOST` reference |
   | `DB_PORT` | MySQL service `MYSQLPORT` reference |
   | `DB_USER` | MySQL service `MYSQLUSER` reference |
   | `DB_PASSWORD` | MySQL service `MYSQLPASSWORD` reference |
   | `DB_NAME` | MySQL service `MYSQLDATABASE` reference |
   | `JWT_SECRET` | Fresh random value of at least 32 bytes; do not print or commit |
   | `RUN_MIGRATIONS` | `true` |
   | `SEED_DEMO` | `true` for initial fictional data; can be set to `false` after first success |
   | `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Dedicated synthetic administrator; strong password stored only in protected variables |
   | `CORS_ORIGIN` | Exact final Vercel HTTPS origin, set after the frontend domain is known |

4. Deploy, confirm the health check is green, and generate the API's public HTTPS domain. Do not publish administrator credentials. The application listens only after migrations and seeding succeed.

Railway's private network is [encrypted with WireGuard](https://docs.railway.com/networking/private-networking/how-it-works). API-to-MySQL traffic stays inside the project; native MySQL TLS is therefore not required for this specific private connection. Public browser-to-API traffic uses Railway-managed HTTPS. If the database is moved to an external provider, use its required TLS and trusted CA rather than exposing this private configuration publicly.

## Vercel setup after account authorization

1. Use the already created personal Vercel project. For automatic Git deployments, grant the Vercel GitHub integration access to this private repository, set the repository root to `/frontend`, framework to Vite, build command `npm run build`, and output directory `dist`. For a local CLI upload, run it from `frontend/`, where the project is already linked; the CLI's root is `.` relative to that directory. Keep the repository private.
2. Add `VITE_API_BASE_URL=https://<verified-railway-api-domain>/api` for Production. This is a public URL, not a secret. Deploy to the free `*.vercel.app` HTTPS domain.
3. Set Railway `CORS_ORIGIN` to the exact Vercel origin, for example `https://<project>.vercel.app` with no path or trailing slash, and redeploy the API. Preview domains have different origins and are not allowed by this single-origin configuration.
4. Confirm `GET /health`, registration/login, events, booking, cancellation, admin operations, and refresh/deep-link behavior at the actual URLs. The Live Demo link belongs in README only **after** this verification.

Do not use a paid Vercel plan or Railway Hobby subscription to bypass a free-plan limit without the developer's explicit approval.

## Maintenance and limitations

- Check Railway Free usage and volume capacity regularly. Once credit is consumed, the demo may stop until the next allowance period. Sleeping services can cause a cold start. No uptime SLA is claimed.
- Back up the MySQL database before any destructive operation. The assessment's demonstration records are fictional, but bookings should persist across ordinary restarts and redeploys.
- Keep `JWT_SECRET`, database variables, and admin credentials in Railway protected variables only. Rotate the demo admin password if it is disclosed. Restrict the MySQL service to private networking.
- Restarting with `RUN_MIGRATIONS=true` checks for pending migrations; it does not synchronize schema automatically. The seed is idempotent and will not replenish seats or re-create deleted demo events with the same codes unless the records are absent.
- Redeploy Vercel when `VITE_API_BASE_URL` changes because Vite embeds it at build time. Redeploy Railway when `CORS_ORIGIN` changes.
- A public demonstration account can create persistent bookings; use fictional data and monitor abuse. Do not put real customer information in this assessment demo.

## Still required before marking the optional item complete

- Authorize a Railway Free account. Vercel CLI is authorized; Vercel's GitHub integration needs access to this private repository only if automatic Git deployment is chosen.
- Create the cloud services without selecting paid options.
- Verify live HTTPS URLs, persistent MySQL behavior, customer/admin flows, and desktop/mobile browsers.
- Record actual provider, URLs, spend, limitations, and smoke-test results in `README.md`, `REQUIREMENTS.md`, and `docs/TEST_REPORT.md`.
