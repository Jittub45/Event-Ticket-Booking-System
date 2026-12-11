# Event Ticket Booking System

This project is a full-stack event ticket booking system for the Incubyte TDD assessment. It provides a REST API for events and bookings and is being developed through Red-Green-Refactor TDD. User registration, login, JWT authorization, event management and search, ticket booking, seat additions, booking history, and cancellation are implemented. The React application screens are still in development.

## Selected technology stack

- Backend: Node.js, TypeScript, Express.js, TypeORM, MySQL
- Frontend: React, TypeScript, Vite, HTML5, CSS3, Tailwind CSS
- Authentication: bcrypt password hashing, one-hour HS256 JWTs, and protected-route middleware
- Testing: Jest and Supertest; Postman testing is planned
- Version control and submission: Git and GitHub

The backend is organized into controllers, services, repositories, entities, DTOs, middleware, and tests.

## Initial setup

Requires Node.js and a MySQL database. Dependencies are installed separately in `backend/` and `frontend/` using `npm install`.

1. Copy `backend/.env.example` to `backend/.env` and provide local MySQL credentials. Set `DB_NAME=event_ticket_booking` for the development database. Set `JWT_SECRET` to a fresh cryptographically random value of at least 32 bytes.
2. Run `npm run build` in `backend/` and `frontend/` to compile each application.
3. From `backend/`, run `node --env-file=.env ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js` to apply pending migrations to the configured database. Automatic schema synchronization is disabled.
4. Run `npm start` in `backend/` and `npm run dev` in `frontend/`.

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

For backend tests, create a separate `event_ticket_booking_test` database and run `npm test` from `backend/`. The test setup checks the development database name, switches to the test database, applies migrations there, and removes users created by the current test run. Tests must not run against the development database.

The implemented routes are `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/events`, `GET /api/events`, `GET /api/events/search`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/book`, `POST /api/events/:id/add-seats`, `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel`. Event mutations and seat additions require an admin JWT; event lists, search, booking, booking history, and cancellation require an authenticated JWT. Event request fields are `eventCode`, `name`, `venue`, `category`, `startsAt` (ISO timestamp with timezone), `ticketPrice` (decimal string with at most two fraction digits), and `availableSeats` (nonnegative integer). Search accepts optional `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, and `maxPrice` query parameters; date bounds use ISO timestamps with timezones, and price bounds use decimal strings. Filters may be combined and return upcoming events only. Booking accepts `{ "tickets": 2 }`, reserves seats within a database transaction, and records a confirmed booking with the price at purchase time. Seat additions accept `{ "seats": 50 }`. Booking history returns only the authenticated user's records, including event details and historical total prices. Cancellation is owner-only, available before the event starts, retains the record, and restores seats atomically once. Events with bookings cannot be deleted; the API returns HTTP 409 and preserves both records. Event and booking timestamps are stored in UTC. The migrations are reversible and schema synchronization remains disabled. Frontend screens, application screenshots, and the final test report will be added when those deliverables exist.

## My AI Usage

ChatGPT and OpenAI Codex have been used to read and analyse the assessment PDF, check the selected stack against it, create and verify the initial project scaffold, develop registration through Red-Green-Refactor, and write the RED and GREEN phases for login. The AI assisted with the TypeORM entity and migration, request validation, bcrypt password hashing and verification, JWT configuration, repository/service/controller wiring, regression tests, test debugging, and the later authentication regression review and cleanup. This has helped organize the TDD workflow and check the database boundary; the implementation and test results were reviewed against the stated requirements. The initial login RED and GREEN commits were separated retrospectively after the GREEN implementation was completed locally; their commit order does not represent the original working sequence. The later authentication regression tests were committed while failing, before their fixes. Those earlier AI-assisted commits include both ChatGPT and OpenAI Codex co-author trailers. After the user's instruction to continue autonomously, OpenAI Codex independently wrote the authorization, event management, event search, transactional booking, seat addition, booking history, and cancellation tests and implementations, investigated date, search wildcard, and booked-event deletion defects, and performed verification and Git operations. The user's actual contribution was selecting the stack, defining security and workflow requirements, reviewing earlier phases, and authorizing autonomous development. A personal reflection on AI's impact still requires the user's own words before final submission.

The complete AI conversation history for this assessment must be exported or copied into `prompts/` exactly as required by the assessment before submission. The folder has been created; a conversation export has not yet been added.
