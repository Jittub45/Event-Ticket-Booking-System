# Executed test report

Date: 2026-12-11. Environment: Windows, Node.js 24, MySQL 8.0.46, installed Chrome. Results below were observed by running the commands; they are not estimates.

## Automated suites

| Suite | Command / environment | Result |
| --- | --- | --- |
| Backend Jest and Supertest | `cd backend; npm.cmd test -- --runInBand --coverage` against `event_ticket_booking_test` | 8 suites, **150/150 tests passed** |
| Backend build | `cd backend; npm.cmd run build` | Passed |
| Backend test TypeScript | `cd backend; npx.cmd tsc -p tsconfig.test.json --noEmit` | Passed |
| Frontend Vitest and React Testing Library | `cd frontend; npm.cmd run test:coverage` | 1 suite, **12/12 tests passed** |
| Frontend build | `cd frontend; npm.cmd run build` | Passed |
| Live browser and API journeys | `cd frontend; npm.cmd run test:e2e` with the isolated backend and Vite running | **4/4 passed**: customer/admin and security in desktop and mobile Chrome |
| Migration round trip | `cd backend; node scripts/verify-migrations.cjs` | All three migrations applied and reversed in a newly created temporary database, then that database was removed |

Total: **166/166 automated tests passed** across Jest, Vitest, and Playwright. Browser tests used real React, Express, TypeORM, and MySQL services. Desktop viewport was 1440 × 900; mobile used the Pixel 7 profile. The browser journeys covered registration, login, search, booking, cancellation, admin creation, edit, seat addition, and eligible deletion. Security runs covered missing, malformed, expired, tampered, and customer-role tokens plus cross-user cancellation.

## Measured coverage

| Suite | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| Backend Jest | 94.93% | 89.27% | 93.47% | 95.20% |
| Frontend Vitest after reusable card extraction | 91.66% | 90.50% | 89.85% | 91.97% |

The backend Jest coverage includes migration files whose `up` and `down` methods are exercised by the separate migration round-trip command, so Jest reports those files at 33.33% statements. The frontend coverage includes `main.tsx`, which the component runner does not mount; the live browser tests exercise that entry point. Coverage directories are generated locally and ignored by Git.

After extracting reusable event and booking cards, all 12 frontend component tests, the frontend build, and all four live desktop/mobile runs passed again. Test and development database counts stayed at their baselines.

On 2026-12-11, a fresh live rerun started the isolated backend on port 3100 and Vite on port 5173. Backend and frontend builds passed, and Playwright passed all four desktop/mobile customer, admin, and security journeys in 25.8 seconds. The test database was 24 users, 0 events, 0 bookings before and after; the development database remained 2 users, 0 events, 0 bookings. The browser run refreshed the synthetic screenshots linked below. This rerun did not repeat the backend Jest or frontend component suites.

## TDD evidence

- Frontend workflow RED: seven new tests failed against the heading-only scaffold; GREEN: seven passed (`ca9ee6e` → `a86b67e`).
- Cancellation confirmation RED: 10 passed, one failed because the first click cancelled immediately; GREEN: 11 passed (`e2cf0d3` → `05e85fd`).
- Exact pricing RED: 11 passed, one failed. The UI displayed `10000000099000000.00` instead of `10000000098999999.99`; GREEN: 12 passed using integer cents (`042ca67` → `788aef5`).
- Backend RED–GREEN history for authorization, event management, search, booking, and booking management is preserved in separate commits and merged pull requests. The initial login RED/GREEN separation was retrospective, as disclosed in `README.md`.

## Database and security verification

- Isolated test database before and after the final suites and browser tests: **24 users, 0 events, 0 bookings**. Browser fixture teardown checks those counts within each test as well.
- Development database before and after: **2 users, 0 events, 0 bookings**. The event and booking migrations were applied to development once, preserving both preexisting users; no automated test targets development.
- `backend/.env` is ignored. The assessment PDF is ignored and excluded from commits. No test prints connection credentials or JWT secrets.
- `npm.cmd audit --omit=dev --audit-level=moderate`: **0 vulnerabilities** for backend production dependencies; frontend production and full audits: **0 vulnerabilities**.
- Backend full audit: **19 moderate findings** in development-only transitive Jest tooling (`glob` and `minimatch` dependency paths). npm reports no compatible fix available. No forced major upgrade was applied.

## Browser evidence

Actual screenshots for login, registration, dashboard, search, booking, My Bookings, cancellation, and admin views are in [`docs/screenshots/`](screenshots/). They use synthetic test data. The live app has not been deployed; deployment is optional in the assessment.

## Remaining submission items

Complete original AI conversation exports for every assessment-related session are not yet available in `prompts/`. The user's own reflection for the `My AI Usage` README section is also pending. These are mandatory assessment items and prevent a claim of full submission completion.

The commit-message review found eight GitHub-generated merges (#1–#8) without AI trailers and two earlier authored commits (`02f1725`, `27d7929`) with only one blank line before their AI trailers. These published commits were not rewritten. Later authored commits and merge #9 use the required spacing.
