# Executed test report

## Latest dual-login and public demo verification, 2026-12-13

The feature used committed RED and GREEN phases: `23b6a48` → `2f4ddbb` for the login interface, `994d950` → `aba660f` for server-side public demo boundaries, and `5e1fdbc` → `1edce00` for clearing credentials across login modes. PRs #19 and #20 merged those changes. The final Vercel production alias and Railway API were checked after deployment.

| Check | Executed result |
| --- | --- |
| Backend Jest/Supertest with isolated MySQL | **167/167** across 12 suites |
| Frontend Vitest/React Testing Library | **20/20** across three suites |
| Local Playwright desktop/mobile | **4/4** customer, admin, and security journeys |
| Combined automated tests | **191/191** |
| Backend coverage: statements / branches / functions / lines | **93.45% / 87.83% / 94.23% / 94.43%** |
| Frontend coverage: statements / branches / functions / lines | **89.34% / 91.04% / 85.52% / 91.71%** |
| Backend and frontend TypeScript/build | Passed |
| Isolated test database after browser suite | **25 users, 0 events, 0 bookings**; no E2E fixture records remained |

The public administrator logged in using only the deliberately published demo credentials and received the `admin` role. API checks returned **403** for baseline edit, deletion, and seat addition; **201** for a unique `PLAY-` event; **409** for duplicate code; **200** for event editing and seat addition; and **204** for deletion. A customer administrator request returned **403**. The unique test event was absent after cleanup and the seeded event remained. Both public desktop Chrome and 393 × 852 mobile Chrome completed customer login, demo credentials display/copy/autofill, admin login, event create/edit/add-seats/delete, and cleanup. Four fresh login screenshots were captured from the Vercel alias and visually inspected; the forms were blank, legible, and free of private data. The other 16 screenshots remain isolated-test captures.

The public demo guard is separate from normal admin authorization. It restricts the published account to unbooked `PLAY-` events, rate-limits mutations to 30 per 15 minutes, and caps the demo event pool at 20. Isolated MySQL tests exercised baseline and booked-event protection, normal demo CRUD, duplicate codes, idempotent seeding, rate limits, and safe reset. The reset test preserved a booked event, its booking, and a baseline event while removing only unbooked fixtures. A stopped browser run once left one synthetic orphan event and admin; their exact IDs and zero-booking status were checked before narrow cleanup. The final isolated database has no E2E event, user, or booking orphans.

## Earlier public deployment checks, 2026-12-13

Railway's first API deployment built but failed its health check with `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` during private MySQL authentication. A regression test failed for Railway private hostnames and passed after the driver option was restricted to loopback and `*.railway.internal` (`bf337a6` → `a89374a`, PR #16). Railway then deployed merge commit `4177f99`, marked it Active, and the public HTTPS `/health` returned `200 {"status":"ok"}`. The Railway MySQL viewer showed the `users`, `events`, `bookings`, and `migrations` tables and all three recorded TypeORM migrations: `CreateUsers20261211000000`, `CreateEvents20261211000001`, and `CreateBookings20261211000002`. The `users` table showed the seeded administrator with role `admin`; five fictional upcoming events and live booking operations confirmed the migrated tables are usable.

Vercel built and published <https://event-ticket-booking-system-rosy.vercel.app> from `frontend/` with `VITE_API_BASE_URL` pointing to the Railway HTTPS `/api`. The public alias loaded the real login form without Vercel sign-in. Railway's exact `CORS_ORIGIN` was deployed; API requests carrying the Vercel origin returned its matching `Access-Control-Allow-Origin` header.

| Live customer check | Observed result |
| --- | --- |
| Register / log in | `201` / `200`, customer role and JWT. |
| Upcoming events / search | Five seeded events; selected event found. |
| Invalid / valid booking | Zero tickets `400`; one ticket `201`, price and confirmed status persisted; seats decreased by one. |
| My Bookings / cancellation | Booking appeared; cancellation `200` restored the seat; repeat cancellation `409`. |
| Authorization | Customer event creation `403`; missing-token event list `401`. |
| Public browser | Customer logged in, searched, booked, saw the booking, confirmed cancellation, and saw `CANCELLED`. Chrome iPhone 16 emulation showed stacked mobile search and booking-history layouts without visible horizontal clipping. |

The synthetic account and cancelled bookings remain in the cloud database as harmless demonstration records. The isolated local development and test databases were not targeted by the live smoke script. Railway marked the deployment of PR #17 merge commit `761c554` Active and successful. After that deployment, the synthetic customer could log in again and retrieve both cancelled bookings, verifying persistence across that cloud redeployment. **At this earlier stage, live administrator checks were unverified; the latest public demo verification above closes that gap.** The private admin password exists only in Railway protected variables and was not read or printed.

Local rerun after PR #16: **160/160 backend tests across 11 suites**, **13/13 frontend tests across two suites**, and **4/4 desktop/mobile browser tests**, for **177/177** automated tests at that stage. Backend coverage (statements/branches/functions/lines): **93.97% / 88.54% / 93.75% / 94.13%**. Frontend coverage: **91.76% / 90.62% / 89.85% / 92.07%**. Backend and frontend builds and backend test TypeScript checking passed. The browser suite reran after the deployment documentation changes and its isolated fixtures left the test database at **25 users, 0 events, 0 bookings**; development remained **2, 0, 0**.

Authenticated GitHub README Preview was visually opened. The hero, registration/login, exploration/booking, history/cancellation, and administrator desktop/mobile screenshot groups rendered legibly. All eight Mermaid diagrams were visually inspected in GitHub Preview: architecture, ER, registration/login, booking, cancellation, concurrency, TDD, and AI collaboration. Tables, badges, and the Live Demo link rendered. The private repository content API independently returned HTTP 200 for all 18 distinct screenshot paths; rendered HTML contained eight Mermaid blocks, 11 tables, and five badges. The local Markdown image/document path and table-of-contents anchor checks also passed. This was a desktop-width visual inspection, not a mobile GitHub README rendering test.

## Live deployment preparation rerun, 2026-12-13

Deployment integration was developed with committed failing tests (`ecf686d`, `888767b`) followed by the implementation (`8d0fa3d`). The new checks cover database-backed health, exact-origin CORS, the frontend's production API URL, and idempotent fictional data seeding. At that point the backend Jest/Supertest run passed **157/157 tests across 11 suites** with measured statements/branches/functions/lines coverage of **93.96% / 88.46% / 93.75% / 94.12%**. The frontend Vitest run passed **13/13 tests across two suites** with **91.76% / 90.62% / 89.85% / 92.07%** coverage. Both production builds and the backend test TypeScript check passed. A fresh Playwright rerun passed **4/4** desktop/mobile journeys against the isolated local MySQL database. The combined total was **174/174** before the later Railway authentication regression tests.

After that browser rerun, the isolated test database remained at **25 users, 0 events, 0 bookings** and the development database at **2 users, 0 events, 0 bookings**. All three migrations again applied and reversed in a separate temporary database. Current backend production and frontend full dependency audits returned **0 findings**; the backend full audit returned **19 moderate development-only findings**.

A separate production-style local rehearsal created a new isolated MySQL database, applied the existing migrations on server startup, seeded five fictional upcoming events and a dedicated admin, checked health and CORS, exercised login, seat addition, registration, booking, cancellation, and persistence after restart, then removed the temporary database. Existing development and test database records were preserved. An empty Vercel project was created in the owner's personal scope; its private GitHub connection needs repository permission. This proves local deploy configuration only; **no public frontend, API, or cloud MySQL URL has yet been verified**. See [deployment notes](DEPLOYMENT.md).

The authenticated GitHub repository page was opened in Chrome. GitHub's rendered README HTML returned HTTP 200 with **18 distinct screenshot references, eight Mermaid blocks, 11 tables, and five badges**. All **18 image paths** separately returned HTTP 200 from the private repository's content API. The prior local Mermaid parser check and Markdown link/anchor check passed. A complete visual review of every expanded GitHub image and diagram remains pending; HTML/API checks do not prove browser rendering quality. The optional live deployment item remains open.

After PR #14 merged, a fresh scan of **652 reachable Git objects and 301 blobs** found the known historical signed URL in two versions of the 2026-12-11 Codex JSONL, including the earlier unredacted access-key identifier. It found no private-key block, GitHub token, or API-token pattern. Reachable paths contained `backend/.env.example` only; no actual `.env`, PEM, P12, PFX, or key file was committed. The old URL expired by its query parameters and no long-lived AWS secret access key was observed. The provisional bundle includes that published historical blob; no history was rewritten.

## Final project cleanup and documentation verification, 2026-12-13

The repository began this pass with **102 tracked files** (excluding Git internals, dependencies, and generated output). Eight zero-byte `.gitkeep` placeholders were removed from already populated directories, leaving **94 tracked files** before documentation commits. No required empty files or unused empty directories remained. Four ignored local audit server logs were also removed. The README now embeds **18 distinct real screenshots** in 19 placements (the dashboard is also the hero image). All 22 local image/document references and table-of-contents anchors resolved. All eight Mermaid diagrams passed the Mermaid parser in a temporary Node/jsdom validation environment; browser rendering was not separately checked in GitHub.

The post-cleanup backend and frontend builds, backend test TypeScript check, **154 backend tests**, and **12 frontend tests** passed again. Coverage remained at the measured values below. The post-cleanup browser suite passed **4/4** desktop and mobile journeys. All three migrations applied and reversed in an isolated temporary database. The development database stayed at **2 users, 0 events, 0 bookings** and the isolated test database stayed at **25, 0, 0** before and after browser tests. The README source and these tests are unchanged by later documentation edits.

| Removed file | Reason |
| --- | --- |
| `backend/src/controllers/.gitkeep` | Directory contains controllers. |
| `backend/src/dtos/.gitkeep` | Directory contains validation DTOs. |
| `backend/src/entities/.gitkeep` | Directory contains TypeORM entities. |
| `backend/src/middleware/.gitkeep` | Directory contains authentication and error middleware. |
| `backend/src/repositories/.gitkeep` | Directory contains repositories. |
| `backend/src/services/.gitkeep` | Directory contains services. |
| `backend/src/tests/.gitkeep` | Directory contains tests. |
| `prompts/.gitkeep` | Directory contains original Codex JSONL files. |
| `backend/audit-backend.err.log`, `backend/audit-backend.out.log` | Ignored local audit server logs. |
| `frontend/audit-frontend.err.log`, `frontend/audit-frontend.out.log` | Ignored local audit server logs. |

No directory was removed. No zero-byte file was retained as required. Imports, build configuration, migrations, and runtime paths did not reference the placeholders. The audit logs were ignored, untracked, and contained no assessment evidence. Generated build output, dependencies, original prompts, screenshots, database records, and Git history were preserved.

### Cleaned-branch fresh-clone rerun

Committed branch `chore/final-project-cleanup` was cloned with `git clone --no-local` to a new temporary path. In that clone, both `npm.cmd install` commands and both builds passed. An independently created `event_ticket_booking_final_audit_20261213` database received all three migrations; the cloned backend started on port 3101, Vite served HTTP **200** on port 5174, and its protected API proxy returned the expected HTTP **401** without a JWT. The clone then used the README's standard safety configuration for tests and passed **154 backend**, **12 frontend**, and **four desktop/mobile browser** tests, backend test TypeScript, and the three-migration apply/reverse round trip. Backend and frontend coverage matched the table below. This is a new clone of the cleaned branch, separate from the earlier 2026-12-13 audit clone. The development database remained **2, 0, 0** and the isolated test database **25, 0, 0** after both browser runs.

Dates: 2026-12-11 and final independent rerun on 2026-12-13. Environment: Windows, Node.js 24, MySQL 8.0.46, installed Chrome. Results below were observed by running the commands; they are not estimates.

## Automated suites

| Suite | Command / environment | Result |
| --- | --- | --- |
| Backend Jest and Supertest | `cd backend; npm.cmd test -- --runInBand --coverage` against `event_ticket_booking_test` | 9 suites, **154/154 tests passed** |
| Backend build | `cd backend; npm.cmd run build` | Passed |
| Backend test TypeScript | `cd backend; npx.cmd tsc -p tsconfig.test.json --noEmit` | Passed |
| Frontend Vitest and React Testing Library | `cd frontend; npm.cmd run test:coverage` | 1 suite, **12/12 tests passed** |
| Frontend build | `cd frontend; npm.cmd run build` | Passed |
| Live browser and API journeys | `cd frontend; npm.cmd run test:e2e` with the isolated backend and Vite running | **4/4 passed**: customer/admin and security in desktop and mobile Chrome |
| Migration round trip | `cd backend; node scripts/verify-migrations.cjs` | All three migrations applied and reversed in a newly created temporary database, then that database was removed |

Current total: **170/170 automated tests passed** across Jest, Vitest, and Playwright in a fresh clone on 2026-12-13. Browser tests used real React, Express, TypeORM, and MySQL services. Desktop viewport was 1440 × 900; mobile used the Pixel 7 profile. The browser journeys covered registration, login, search, booking, cancellation, admin creation, edit, seat addition, and eligible deletion. Security runs covered missing, malformed, expired, tampered, and customer-role tokens plus cross-user cancellation.

## Measured coverage

| Suite | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| Backend Jest | 94.94% | 89.27% | 93.47% | 95.21% |
| Frontend Vitest after reusable card extraction | 91.66% | 90.50% | 89.85% | 91.97% |

The backend Jest coverage includes migration files whose `up` and `down` methods are exercised by the separate migration round-trip command, so Jest reports those files at 33.33% statements. The frontend coverage includes `main.tsx`, which the component runner does not mount; the live browser tests exercise that entry point. Coverage directories are generated locally and ignored by Git.

After extracting reusable event and booking cards, all 12 frontend component tests, the frontend build, and all four live desktop/mobile runs passed again. Test and development database counts stayed at their baselines.

On 2026-12-11, a fresh live rerun started the isolated backend on port 3100 and Vite on port 5173. Backend and frontend builds passed, and Playwright passed all four desktop/mobile customer, admin, and security journeys in 25.8 seconds. The test database was 24 users, 0 events, 0 bookings before and after; the development database remained 2 users, 0 events, 0 bookings. The browser run refreshed the synthetic screenshots linked below. This rerun did not repeat the backend Jest or frontend component suites.

## Independent fresh-clone audit, 2026-12-13

I cloned committed branch `docs/live-verification` into a new temporary directory, then followed the README's npm install, environment configuration, build, migration, and startup commands. Both `npm.cmd install` commands and both builds passed. A fresh `event_ticket_booking_audit_20261213` database received all three migrations; it contained 0 users, 0 events, and 0 bookings after startup. The cloned backend started on port 3101, the cloned Vite frontend started on port 5174, the frontend returned HTTP 200, and its protected API proxy returned the expected HTTP 401. This temporary database did not replace or modify either existing database. The backend test script requires the README's standard `DB_NAME=event_ticket_booking` safety setting and then redirects itself to `event_ticket_booking_test`; I restored that setting in the clone before testing. The clone then passed 154 backend tests, 12 frontend tests, all four browser runs, backend test TypeScript checking, both builds, and the three-migration apply/reverse round trip. The clone's browser tests used ports 3100 and 5173. The existing development database remained 2 users, 0 events, 0 bookings.

All **11 specified API endpoints** are registered in `backend/src/app.ts` and exercised by backend Supertest suites. The fresh-clone browser journeys also exercised the user and admin workflows against live MySQL:

| Endpoint | Verification |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Registration and login suites; browser account journeys |
| `POST /api/events`, `GET /api/events`, `GET /api/events/search` | Event and search suites; browser admin creation and customer search |
| `PUT /api/events/:id`, `DELETE /api/events/:id` | Event suite; browser admin edit and eligible deletion |
| `POST /api/events/:id/book`, `POST /api/events/:id/add-seats` | Booking and seat suites; browser booking and admin seat addition |
| `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` | Booking management suite; browser history and cancellation |

The backend suites assert unique event codes on create/update, whole positive ticket counts, insufficient-seat rejection without mutation, no booking of started events, persisted historical totals and timestamps, owner-only cancellation before start, seat restoration exactly once, and concurrent booking/addition/cancellation behavior. Auth tests assert public registration cannot create admins and protected routes reject invalid or unauthorized tokens. MySQL foreign keys prevent deletion of booked events, including cancelled bookings. Review of controller, DTO, service, repository, migration, frontend API, and UI paths found no other reproducible functional defect after the local MySQL authentication fix.

I opened the captured desktop and Pixel 7 images for dashboard, search/booking, My Bookings, and admin management. Text, forms, actions, and status messages were legible, with mobile columns stacking and no visible horizontal clipping. The screenshots were regenerated by the live source-checkout browser run during this audit.

The final reachable-history scan covered **70 commits, 601 reachable objects, and 281 blobs** at the time of that scan. It found no committed `.env`, private key, GitHub token, JWT, or configured database/JWT secret. It did find an AWS signed PDF URL in the original 2026-12-11 Codex JSONL transcript. That URL appeared twice and included an AWS access-key identifier, a session security token, and a signature. Its query parameters specify signing on 2026-12-10 at 19:24:17 UTC and expiry after 3,600 seconds, so the URL expired on 2026-12-10 at 20:24:17 UTC; no request to the historical URL was made. Those URL fields do **not** expose the long-lived AWS secret access key, and no such secret was found in the scan. The current original-format JSONL copy has only those six credential-field values redacted, with all 7,511 records retained and valid. The earlier published blob remains reachable in Git history because published history was not rewritten. This expired URL alone does not establish a need for credential rotation; the signing credential owner need only investigate if independent evidence of an active-secret exposure appears. Earlier `.env.example` alerts were literal placeholder text. Git metadata records the root commit `02f1725` at 2026-12-11 11:55:36 +05:30; there is no evidence of the assessment receipt date, so the required ordering cannot be verified. Originality beyond the reviewed repository also cannot be proven from Git history alone.

## TDD evidence

- Frontend workflow RED: seven new tests failed against the heading-only scaffold; GREEN: seven passed (`ca9ee6e` → `a86b67e`).
- Cancellation confirmation RED: 10 passed, one failed because the first click cancelled immediately; GREEN: 11 passed (`e2cf0d3` → `05e85fd`).
- Exact pricing RED: 11 passed, one failed. The UI displayed `10000000099000000.00` instead of `10000000098999999.99`; GREEN: 12 passed using integer cents (`042ca67` → `788aef5`).
- Backend RED–GREEN history for authorization, event management, search, booking, and booking management is preserved in separate commits and merged pull requests. The initial login RED/GREEN separation was retrospective, as disclosed in `README.md`.
- Local MySQL authentication compatibility RED: all four new configuration checks failed because `allowPublicKeyRetrieval` was absent. GREEN: all four passed after enabling it only for loopback hosts (`6a5ace1` → `55a1f2f`). The full fresh-clone suites then passed.

## Database and security verification

- The 2026-12-13 isolated test database baseline was **25 users, 0 events, 0 bookings**, and remained exactly **25, 0, 0** after the complete fresh-clone suites and browser tests. Two uniquely identified synthetic users and one event left from an interrupted prior live run were removed before the baseline. One other preexisting test user was preserved because its provenance was not established. Browser fixture teardown also checks counts within each test.
- Development database before and after: **2 users, 0 events, 0 bookings**. The event and booking migrations were applied to development once, preserving both preexisting users; no automated test targets development.
- `backend/.env` is ignored. The assessment PDF is ignored and excluded from commits. No test prints connection credentials or JWT secrets.
- `npm.cmd audit --omit=dev --audit-level=moderate`: **0 vulnerabilities** for backend production dependencies; frontend production and full audits: **0 vulnerabilities**.
- Backend full audit on the final 2026-12-13 rerun: **19 moderate findings** in development-only transitive Jest tooling (`glob` and `minimatch` dependency paths). No forced dependency change was applied. Backend production and frontend full audits each reported **0** findings. An earlier 2026-12-13 audit had reported 18 moderate findings; the current result is used here and in the README.

## Browser evidence

Actual screenshots for login, registration, dashboard, search, booking, My Bookings, cancellation, and admin views are in [`docs/screenshots/`](screenshots/). They use synthetic test data. The live app has not been deployed; deployment is optional in the assessment.

## Remaining submission items

One completed original-format Codex session file from 2026-12-11 is in `prompts/`, with only the six permitted signed-URL credential-field redactions described above. A valid JSONL snapshot of the active 2026-12-13 Codex session is present, but must be refreshed after this session ends. The original ChatGPT conversations are not available through the local Codex session store and need manual export. The user's own reflection for the `My AI Usage` README section is also pending. These mandatory items prevent a claim of full submission completion.

The commit-message review found eight GitHub-generated merges (#1–#8) without AI trailers and two earlier authored commits (`02f1725`, `27d7929`) with only one blank line before their AI trailers. These published commits were not rewritten. Later authored commits and merge #9 use the required spacing.
