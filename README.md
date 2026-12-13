# Event Ticket Booking System

This project is a full-stack event ticket booking system for the Incubyte TDD assessment. It provides a persistent REST API and a responsive React application. Customers can register, log in, search upcoming events, book tickets, view their history, and cancel eligible bookings. Admins can create, edit, and delete eligible events and add seats. Features were developed with Red-Green-Refactor TDD, subject to the initial login history disclosure below.

## Selected technology stack

- Backend: Node.js, TypeScript, Express.js, TypeORM, MySQL
- Frontend: React, TypeScript, Vite, HTML5, CSS3, Tailwind CSS
- Authentication: bcrypt password hashing, one-hour HS256 JWTs, and protected-route middleware
- Testing: Jest, Supertest, Vitest, React Testing Library, and Playwright; API routes can also be exercised with Postman
- Version control and submission: Git and GitHub

The backend is organized into controllers, services, repositories, entities, DTOs, middleware, and tests.

## Architecture and database

The backend flow is **controller → DTO validation → service → repository → TypeORM → MySQL**. Authentication middleware verifies HS256 JWTs and role middleware restricts admin routes. Event and booking services use MySQL transactions and row locks for seat changes. Ticket totals use integer cents in both backend and frontend; persisted monetary values use `DECIMAL` columns. The React app separates API requests, date and money helpers, and reusable event and booking card components.

`users` stores names, unique emails, bcrypt hashes, and customer/admin roles. `events` stores a unique code, name, venue, category, UTC start time, decimal ticket price, and available seats. `bookings` links a user and event and stores quantity, historical total price, UTC booking time, and confirmed/cancelled status. Foreign keys prevent deleting booked events; that operation returns 409 even if a booking was cancelled. Schema changes use reversible migrations. TypeORM `synchronize` is disabled.

## Windows setup

The verified environment used Node.js 24 and MySQL 8.0.46. Install Node.js, npm, and MySQL, then create separate development and test databases. Run these SQL statements in a MySQL administrative session if the databases do not exist:

```sql
CREATE DATABASE event_ticket_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE event_ticket_booking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

From the repository root in PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Set-Location backend
npm.cmd install
npm.cmd run build
node --env-file=.env ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
npm.cmd start
```

Before the migration command, edit the ignored `backend/.env` with your own MySQL host, port, username, password, `DB_NAME=event_ticket_booking`, `PORT=3000`, and a fresh `JWT_SECRET`. Do not commit `.env`. In a second PowerShell terminal, from the repository root:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

Open the local URL printed by Vite (normally `http://127.0.0.1:5173`). The Vite development proxy sends `/api` requests to port 3000. For a different backend port, set `API_PROXY_TARGET` to its local URL before starting Vite. A production deployment must route `/api` to the backend on the same origin or configure an equivalent reverse proxy. The assessment does not require live deployment.

From `backend/`, the following PowerShell commands replace the blank `JWT_SECRET` value in `.env` without displaying the generated secret:

```powershell
$jwtBytes = New-Object byte[] 32
$jwtRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try { $jwtRng.GetBytes($jwtBytes) } finally { $jwtRng.Dispose() }
$jwtSecret = [Convert]::ToBase64String($jwtBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
$envFile = Resolve-Path -LiteralPath '.env'
$envText = [System.IO.File]::ReadAllText($envFile)
$envText = [regex]::Replace($envText, '(?m)^JWT_SECRET=.*$', 'JWT_SECRET=' + $jwtSecret)
[System.IO.File]::WriteAllText($envFile, $envText, [System.Text.UTF8Encoding]::new($false))
```

Keep `.env` private. The backend refuses to start if `JWT_SECRET` is missing or shorter than 32 bytes.

For a local MySQL server reached through `localhost`, `127.0.0.1`, or `::1`, the database client permits the server's RSA public-key retrieval when its password authentication requires it. This setting remains disabled for remote database hosts; configure trusted TLS or a pinned server key for remote deployments.

For backend tests, create the separate `event_ticket_booking_test` database and run `npm.cmd test -- --runInBand` from `backend/`. The test setup checks the development database name, switches to the test database, applies migrations there, and removes only records created by the current test run. Tests must not run against the development database.

## API

Protected requests use `Authorization: Bearer <token>`. Login returns a one-hour HS256 JWT and safe user data. Public registration always creates a customer. Passwords and hashes are never returned.

| Route | Access | Main request and result |
| --- | --- | --- |
| `POST /api/auth/register` | Public | `{name,email,password}`; creates customer (201), duplicate email (409) |
| `POST /api/auth/login` | Public | `{email,password}`; returns `{token,user}` (200), invalid credentials (401) |
| `POST /api/events` | Admin | Event fields below; creates event (201) |
| `GET /api/events` | Authenticated | Upcoming events (200) |
| `GET /api/events/search` | Authenticated | Combined search filters below (200) |
| `PUT /api/events/:id` | Admin | Event fields below; updates event (200) |
| `DELETE /api/events/:id` | Admin | Deletes unbooked event (204); booked event (409) |
| `POST /api/events/:id/add-seats` | Admin | `{ "seats": 50 }`; returns updated event (200) |
| `POST /api/events/:id/book` | Authenticated | `{ "tickets": 2 }`; returns confirmed booking (201) |
| `GET /api/bookings/me` | Authenticated | Current user's confirmed and cancelled bookings (200) |
| `POST /api/bookings/:id/cancel` | Booking owner | Cancels before event start and restores seats (200) |

Event fields are `eventCode`, `name`, `venue`, `category`, `startsAt` (ISO timestamp with timezone), `ticketPrice` (decimal string with at most two fractional digits), and `availableSeats` (nonnegative integer). Search accepts optional `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, and `maxPrice` parameters; date bounds use ISO timestamps with timezones and price bounds use decimal strings. Filters can be combined. Errors use `{ "error": "..." }` with appropriate 400, 401, 403, 404, 409, or 413 status codes. Invalid booking requests do not change seats. Booking and cancellation are transactional and prevent concurrent overselling or double restoration.

## Safe admin provisioning

Register a normal customer account first. A trusted database operator can then verify the intended account and promote it using a MySQL session with appropriate privileges:

```sql
UPDATE users SET role = 'admin'
WHERE email = 'verified-admin@example.com' AND role = 'customer';
SELECT ROW_COUNT();
```

Replace the example email with the vetted account and require `ROW_COUNT()` to be exactly one. Log out and log in again to obtain an admin-role token. No public endpoint accepts or changes a requested role. Do not create a public admin registration path or include database credentials in scripts or screenshots.

## Tests and results

From `backend/`, run `npm.cmd test -- --runInBand --coverage`, `npm.cmd run build`, and `npx.cmd tsc -p tsconfig.test.json --noEmit`. From `frontend/`, run `npm.cmd run test:coverage` and `npm.cmd run build`. The latest measured results and coverage are recorded in [the test report](docs/TEST_REPORT.md).

Browser tests use the **test database only**. Build the backend first. Run these commands in three separate PowerShell terminals:

```powershell
# Terminal 1, from backend/
npm.cmd run start:e2e

# Terminal 2, from frontend/
$env:API_PROXY_TARGET = 'http://127.0.0.1:3100'
npm.cmd run dev -- --host 127.0.0.1

# Terminal 3, from frontend/
npm.cmd run test:e2e
```

The test server forces `event_ticket_booking_test` on port 3100. Playwright uses installed Chrome and exercises desktop and mobile viewports. Fixture identifiers are generated per run, verified absent before use, and cleaned up by confirmed IDs; row counts are checked afterward.

## Application screenshots

All images were captured from the real application during Playwright tests with synthetic test accounts and the isolated database.

| Workflow | Desktop | Mobile |
| --- | --- | --- |
| Login | [View](docs/screenshots/desktop-login.png) | [View](docs/screenshots/mobile-login.png) |
| Registration | [View](docs/screenshots/desktop-registration.png) | [View](docs/screenshots/mobile-registration.png) |
| Event dashboard | [View](docs/screenshots/desktop-event-dashboard.png) | [View](docs/screenshots/mobile-event-dashboard.png) |
| Search and filters | [View](docs/screenshots/desktop-search-filters.png) | [View](docs/screenshots/mobile-search-filters.png) |
| Ticket booking | [View](docs/screenshots/desktop-ticket-booking.png) | [View](docs/screenshots/mobile-ticket-booking.png) |
| My Bookings | [View](docs/screenshots/desktop-my-bookings.png) | [View](docs/screenshots/mobile-my-bookings.png) |
| Admin dashboard | [View](docs/screenshots/desktop-admin-dashboard.png) | [View](docs/screenshots/mobile-admin-dashboard.png) |

The frontend keeps the JWT in memory and clears it on logout or a protected 401 response. Reloading the page requires login again. This avoids writing tokens to browser storage.

## My AI Usage

ChatGPT and OpenAI Codex were used to read and analyse the assessment PDF, check the selected stack against it, create and verify the initial scaffold, develop registration through Red-Green-Refactor, and write the initial login tests and implementation. AI assistance covered the TypeORM entity and migration, request validation, bcrypt password hashing and verification, JWT configuration, layered wiring, regression tests, debugging, and authentication review. The initial login RED and GREEN commits were separated retrospectively after the GREEN implementation was completed locally; their order does not represent the original working sequence. Later authentication regression tests were committed while failing, before fixes. Those earlier AI-assisted commits include both ChatGPT and OpenAI Codex co-author trailers.

After the user's instruction to continue autonomously, OpenAI Codex independently wrote authorization, event management, search, transactional booking, seat addition, booking history, cancellation, frontend, and browser tests and implementations. Codex investigated date validation, search wildcards, booked-event deletion, frontend cancellation confirmation, and large-price precision; it ran builds, tests, audits, database checks, Git operations, and pull request merges. The user selected the stack, specified security and workflow requirements, reviewed early phases, provided local MySQL setup, and authorized autonomous development. The AI accelerated implementation and generated repeatable test evidence; all pass counts and coverage figures reported here come from actual executed commands. **The user's own reflection on AI's impact is still pending and must be supplied in the user's words before final submission.**

The complete AI conversation history for **every assessment-related session** must be exported or copied into `prompts/` in its original format before submission. Do not summarize or omit sessions. Permitted redactions are limited to credentials, personal information, and local file paths. The complete original 2026-12-11 Codex session file is present in `prompts/` and matches its local source byte-for-byte. A JSONL snapshot of the active 2026-12-13 Codex session is also present; it must be refreshed after this session ends to become complete. All ChatGPT conversations used for assessment analysis, stack/scaffold planning, registration, login, or later assessment work must be manually identified and exported by the user; their number and titles cannot be verified from the Codex session store. This mandatory deliverable remains pending.

## Known limitations

- Complete ChatGPT session exports, the final export of the active Codex session, and the user's own AI-impact reflection are pending.
- There is no live deployment; the assessment describes deployment as optional.
- The 2026-12-13 fresh-clone `npm audit` reports 18 moderate findings in backend development-only transitive Jest dependencies (`glob`/`minimatch`); npm proposes a forced Jest version change for root findings. Both production audits and the complete frontend audit report zero vulnerabilities.
- Admin provisioning is an intentional database-operator step. Existing JWTs retain their issued role until their one-hour expiry, so users must log in again after a role change.
- GitHub-generated merge commits #1–#8 do not contain AI co-author trailers. Two earlier authored commits (`02f1725`, `27d7929`) contain the trailers but have only one blank line before them. Later authored feature commits and merge #9 use the required two blank lines. Published history is preserved without rewriting these exceptions.
- `Jitendra-Kumar.bundle` remains provisional until the missing complete AI exports and personal reflection are added and the bundle is regenerated.
