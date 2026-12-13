# Executed test report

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

The 60 commits present at the initial history scan and 454 uniquely named objects were scanned for private keys, GitHub/AWS tokens, bearer JWTs, credential files, and configured secrets. The three subsequent audit documentation and merge commits were reviewed separately, including both original JSONL files before publication. No committed credential was identified. The only content alerts were the literal replacement password in two historical versions of `backend/.env.example`. Git metadata records the root commit `02f1725` at 2026-12-11 11:55:36 +05:30; there is no evidence of the assessment receipt date, so the required ordering cannot be verified. Originality beyond the reviewed repository also cannot be proven from Git history alone.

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
- Backend full audit on 2026-12-13: **18 moderate findings** in development-only transitive Jest tooling (`glob` and `minimatch` dependency paths). npm reports a forced Jest version change for the root findings. No forced dependency change was applied. The 2026-12-11 audit had reported 19 moderate findings.

## Browser evidence

Actual screenshots for login, registration, dashboard, search, booking, My Bookings, cancellation, and admin views are in [`docs/screenshots/`](screenshots/). They use synthetic test data. The live app has not been deployed; deployment is optional in the assessment.

## Remaining submission items

One completed original Codex session file from 2026-12-11 has been copied byte-for-byte into `prompts/` and matched to its source by SHA-256. A valid JSONL snapshot of the active 2026-12-13 Codex session is present, but must be refreshed after this session ends. The original ChatGPT conversations are not available through the local Codex session store and need manual export. The user's own reflection for the `My AI Usage` README section is also pending. These mandatory items prevent a claim of full submission completion.

The commit-message review found eight GitHub-generated merges (#1–#8) without AI trailers and two earlier authored commits (`02f1725`, `27d7929`) with only one blank line before their AI trailers. These published commits were not rewritten. Later authored commits and merge #9 use the required spacing.
