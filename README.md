# Event Ticket Booking System

**A responsive event marketplace backed by a transactional REST API.** Customers discover upcoming events, reserve seats, track bookings, and cancel eligible reservations. Administrators manage events and capacity. The application was built for the Incubyte TDD kata with React, Express, TypeORM, and persistent MySQL.

![Backend: 167 tests passing](https://img.shields.io/badge/backend-167%20tests%20passing-176b5e) ![Frontend: 20 tests passing](https://img.shields.io/badge/frontend-20%20tests%20passing-176b5e) ![Browser: 4 tests passing](https://img.shields.io/badge/browser-4%20tests%20passing-176b5e) ![Backend statement coverage: 93.45%](https://img.shields.io/badge/backend%20statements-93.45%25-176b5e) ![Frontend statement coverage: 89.34%](https://img.shields.io/badge/frontend%20statements-89.34%25-176b5e)

**[Open the Live Demo](https://event-ticket-booking-system-rosy.vercel.app)** · [Backend health](https://event-ticket-booking-system-production-bd7eb5cd.up.railway.app/health) · [Deployment and cost details](docs/DEPLOYMENT.md). Customer and public demo administrator workflows passed live desktop/mobile browser and API checks with persistent Railway MySQL.

![Evently upcoming events dashboard showing a real test event, search fields, available seats, and a booking control](docs/screenshots/desktop-event-dashboard.png)

<sub>Actual desktop Chrome capture from the isolated MySQL browser test. All example accounts and events are synthetic.</sub>

## Contents

- [At a glance](#at-a-glance)
- [Try the live demo](#try-the-live-demo)
- [Application showcase](#application-showcase)
- [Architecture and data](#architecture-and-data)
- [Request flows](#request-flows)
- [Technology stack](#technology-stack)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Testing and quality](#testing-and-quality)
- [Security and reliability](#security-and-reliability)
- [My AI Usage](#my-ai-usage)
- [Known limitations and evidence](#known-limitations-and-evidence)
- [Deployment plan](docs/DEPLOYMENT.md)

## At a glance

| Customer | Administrator | Engineering |
| --- | --- | --- |
| Register, log in, search by seven filters, choose ticket quantity, book, see history, and cancel before an event starts. | Create, edit, and delete eligible events; add seats; see the same event and booking views. | JWT protected routes, bcrypt hashes, validated DTOs, SQL constraints, transactional seat changes, row locks, and isolated MySQL tests. |

The interface keeps JWTs in memory and clears them on logout or a protected 401 response. Reloading requires another login. Prices are calculated in integer cents and stored in MySQL `DECIMAL` columns. Event and booking changes use reversible migrations; TypeORM schema synchronization is disabled.

## Try the live demo

Open the [public application](https://event-ticket-booking-system-rosy.vercel.app). Select **Customer Login** to sign in or use **Create account** to register a customer; successful customer login opens Upcoming events. Select **Admin Login** and click **Use Demo Credentials** to fill the public assessment account, then **Sign in as Administrator** to open the admin dashboard. The displayed credentials are intentionally public and belong only to this fictional demo environment:

| Public demo administrator | Value |
| --- | --- |
| Email | `demo.admin@evently.example` |
| Password | `EventlyDemoAdmin2026!` |

Create event codes beginning with `PLAY-` to try editing, seat addition, and deletion. Seeded events are read-only for this account; `PLAY-` events with bookings are also protected. Demo mutations are limited to 30 per 15 minutes and at most 20 `PLAY-` events can exist. These restrictions apply only to the public demo account. The login choice never grants a role: the API and signed JWT enforce the authenticated role. Do not use personal data in this public demonstration.

## Application showcase

These are **real application screenshots** captured by Playwright in desktop Chrome and mobile viewports. The four login images were captured from the deployed public Vercel application; the populated registration, event, booking, and admin views come from the isolated MySQL browser suite. All example data is fictional. Open a group to see the full images.

<details>
<summary><strong>Account access: login and registration</strong></summary>

| Desktop | Mobile |
| --- | --- |
| <img src="docs/screenshots/desktop-login.png" alt="Deployed desktop customer login with distinct customer and admin choices" width="700"><br><sub>Customer login · public deployment</sub> | <img src="docs/screenshots/mobile-login.png" alt="Deployed mobile customer login with two role choices and accessible form" width="300"><br><sub>Customer login · public deployment</sub> |
| <img src="docs/screenshots/desktop-admin-login.png" alt="Deployed desktop administrator login with public demo credentials and autofill control" width="700"><br><sub>Administrator login · public deployment</sub> | <img src="docs/screenshots/mobile-admin-login.png" alt="Deployed mobile administrator login showing public demo credentials and controls" width="300"><br><sub>Administrator login · public deployment</sub> |
| <img src="docs/screenshots/desktop-registration.png" alt="Desktop registration form with synthetic email" width="700"><br><sub>Registration</sub> | <img src="docs/screenshots/mobile-registration.png" alt="Mobile registration form with synthetic email" width="300"><br><sub>Registration</sub> |

</details>

<details>
<summary><strong>Explore, filter, and reserve seats</strong></summary>

| Desktop | Mobile |
| --- | --- |
| <img src="docs/screenshots/desktop-event-dashboard.png" alt="Desktop upcoming event dashboard with a bookable event" width="700"><br><sub>Upcoming events and ticket quantity</sub> | <img src="docs/screenshots/mobile-event-dashboard.png" alt="Mobile upcoming event dashboard with stacked search and booking controls" width="300"><br><sub>Upcoming events and ticket quantity</sub> |
| <img src="docs/screenshots/desktop-search-filters.png" alt="Desktop search filters narrowing to Winter Jazz" width="700"><br><sub>Combined name and venue search</sub> | <img src="docs/screenshots/mobile-search-filters.png" alt="Mobile search fields narrowing to Winter Jazz" width="300"><br><sub>Combined name and venue search</sub> |
| <img src="docs/screenshots/desktop-ticket-booking.png" alt="Desktop booking confirmation with two tickets and reduced remaining seats" width="700"><br><sub>Booking confirmation and updated seats</sub> | <img src="docs/screenshots/mobile-ticket-booking.png" alt="Mobile booking confirmation with two tickets and updated seats" width="300"><br><sub>Booking confirmation and updated seats</sub> |

</details>

<details>
<summary><strong>Booking history and cancellation</strong></summary>

| Desktop | Mobile |
| --- | --- |
| <img src="docs/screenshots/desktop-my-bookings.png" alt="Desktop My Bookings view showing a confirmed reservation" width="700"><br><sub>Confirmed booking</sub> | <img src="docs/screenshots/mobile-my-bookings.png" alt="Mobile My Bookings view showing a confirmed reservation" width="300"><br><sub>Confirmed booking</sub> |
| <img src="docs/screenshots/desktop-cancelled-booking.png" alt="Desktop cancellation confirmation and cancelled status" width="700"><br><sub>Cancellation and seat restoration</sub> | <img src="docs/screenshots/mobile-cancelled-booking.png" alt="Mobile cancellation confirmation and cancelled status" width="300"><br><sub>Cancellation and seat restoration</sub> |

</details>

<details>
<summary><strong>Administrator event management</strong></summary>

| Desktop | Mobile |
| --- | --- |
| <img src="docs/screenshots/desktop-admin-dashboard.png" alt="Desktop admin event creation form and manage event controls" width="700"><br><sub>Event creation and management</sub> | <img src="docs/screenshots/mobile-admin-dashboard.png" alt="Mobile admin event creation form and manage event controls" width="300"><br><sub>Event creation and management</sub> |
| <img src="docs/screenshots/desktop-admin-updated-event.png" alt="Desktop admin view after event editing and seat addition" width="700"><br><sub>Event editing and seat addition</sub> | <img src="docs/screenshots/mobile-admin-updated-event.png" alt="Mobile admin view after event editing and seat addition" width="300"><br><sub>Event editing and seat addition</sub> |

</details>

## Architecture and data

```mermaid
flowchart LR
    Browser["React SPA<br/>Vite / HTML5 / CSS3 / Tailwind"] -->|"fetch /api"| API["Express REST API"]
    API --> Public["Public auth routes"]
    API --> Protected["Protected event and booking routes"]
    Protected --> JWT["HS256 JWT authentication middleware"]
    JWT --> Role["Admin role middleware<br/>admin routes only"]
    Public --> Controllers["Controllers and DTO validation"]
    JWT --> Controllers
    Role --> Controllers
    Controllers --> Services["Registration, login, event, booking services"]
    Services --> Repos["User, event, booking repositories"]
    Repos --> ORM["TypeORM"]
    ORM --> DB[("MySQL<br/>users / events / bookings")]
```

The controllers parse requests and produce safe responses. Services enforce business rules; repositories isolate persistence. The booking and cancellation services use transactions and event row locks. Admin routes require a JWT carrying the admin role; public registration always assigns the customer role.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : makes
    EVENTS ||--o{ BOOKINGS : receives
    USERS {
        INT id PK
        VARCHAR_255 name
        VARCHAR_255 email UK
        VARCHAR_255 password_hash
        VARCHAR_20 role
    }
    EVENTS {
        INT id PK
        VARCHAR_64 event_code UK
        VARCHAR_255 name
        VARCHAR_255 venue
        VARCHAR_100 category
        DATETIME_3 starts_at
        DECIMAL_10_2 ticket_price
        UNSIGNED_INT available_seats
    }
    BOOKINGS {
        INT id PK
        INT user_id FK
        INT event_id FK
        UNSIGNED_INT tickets
        DECIMAL_20_2 total_price
        DATETIME_3 booked_at
        ENUM status
    }
```

The unique indexes protect user email and event code, including concurrent writes. Each booking references one user and one event. Foreign keys restrict deletion of users or events with bookings, including cancelled bookings. `bookings.total_price` preserves the price paid even when an event price changes. `starts_at` and `booked_at` are handled as UTC timestamps.

## Request flows

### Registration and login

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant API as Express auth controller
    participant Service as Auth services
    participant Repo as User repository
    participant DB as MySQL
    User->>UI: Enter account details
    UI->>API: POST /api/auth/register
    API->>API: Validate name, email, password
    API->>Service: register(validated input)
    Service->>Repo: Find email, hash password with bcrypt, save customer
    Repo->>DB: INSERT user (unique email)
    DB-->>Repo: New user or duplicate error
    Repo-->>API: Safe user or 409
    API-->>UI: 201 safe user or validation error
    User->>UI: Log in
    UI->>API: POST /api/auth/login
    API->>API: Validate credentials shape
    API->>Service: login(validated input)
    Service->>Repo: Find user and compare bcrypt hash
    Repo->>DB: SELECT user including hash
    DB-->>Service: User record or no match
    Service->>Service: Sign one-hour HS256 JWT on valid credentials
    Service-->>UI: 200 token and safe user, or 401
```

### Ticket booking

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React UI
    participant API as Express and JWT middleware
    participant Booking as Booking service
    participant DB as MySQL via TypeORM
    Customer->>UI: Choose quantity and Book
    UI->>API: POST /api/events/:id/book with Bearer JWT
    API->>API: Verify JWT and validate event ID and whole ticket count
    API->>Booking: book(user ID, event ID, tickets)
    Booking->>DB: BEGIN and SELECT event FOR UPDATE
    DB-->>Booking: Locked event row
    alt Event started or seats insufficient
        Booking->>DB: ROLLBACK
        Booking-->>API: 400 or 409
    else Eligible booking
        Booking->>DB: UPDATE available seats and INSERT historical booking
        Booking->>DB: COMMIT
        Booking-->>API: Confirmed booking
    end
    API-->>UI: 201 booking or clear error
```

### Booking cancellation

```mermaid
sequenceDiagram
    actor Customer
    participant API as Express and JWT middleware
    participant Booking as Booking service
    participant DB as MySQL via TypeORM
    Customer->>API: POST /api/bookings/:id/cancel with Bearer JWT
    API->>API: Verify JWT and validate booking ID
    API->>Booking: cancel(user ID, booking ID)
    Booking->>DB: BEGIN and read booking to check owner
    Booking->>DB: Lock event row, then booking row
    alt Wrong owner, started event, or already cancelled
        Booking->>DB: ROLLBACK
        Booking-->>API: 403, 400, or 409
    else Eligible cancellation
        Booking->>DB: Mark cancelled and restore tickets to event
        Booking->>DB: COMMIT
        Booking-->>API: Updated booking
    end
    API-->>Customer: 200 booking or clear error
```

### Concurrent booking protection

```mermaid
sequenceDiagram
    actor A as Customer A
    actor B as Customer B
    participant SA as Booking transaction A
    participant SB as Booking transaction B
    participant DB as MySQL event row
    A->>SA: Book final seats
    B->>SB: Book same seats
    SA->>DB: SELECT event FOR UPDATE
    DB-->>SA: Row locked, original seat count
    SB->>DB: SELECT event FOR UPDATE
    Note over SB,DB: B waits for A's row lock
    SA->>DB: Decrement seats, insert booking, COMMIT
    DB-->>SB: Lock granted with updated seat count
    SB->>SB: Recheck availability
    SB->>DB: ROLLBACK if insufficient
    SB-->>B: 409 without second booking or seat change
    SA-->>A: 201 confirmed booking
```

## Technology stack

| Technology | Purpose and selection |
| --- | --- |
| Node.js, TypeScript, Express | Permitted backend stack; typed REST handlers and middleware. |
| MySQL, TypeORM | Persistent relational data, migrations, constraints, transactions, and row locks. |
| bcrypt, JWT | Password verification and one-hour signed access tokens. |
| React, Vite, HTML5, CSS3, Tailwind CSS | Required responsive SPA stack with fast local builds. |
| Jest, Supertest | Backend unit and HTTP integration tests against isolated MySQL. |
| Vitest, React Testing Library | Frontend component behavior and measured coverage. |
| Playwright, Chrome | Real desktop/mobile UI and API journeys with synthetic fixtures. |

## API reference

Prefix every path with the backend origin, usually `http://127.0.0.1:3000`. Protected routes require `Authorization: Bearer <token>`. JSON validation errors have the shape `{"error":"message"}`.

| Method and route | Access | Request | Success | Notable errors |
| --- | --- | --- | --- | --- |
| `POST /api/auth/register` | Public | `name`, `email`, `password` | 201 safe user | 400 invalid fields, 409 duplicate email |
| `POST /api/auth/login` | Public | `email`, `password` | 200 token and safe user | 400 invalid fields, 401 invalid credentials |
| `POST /api/events` | Admin | Event fields below | 201 event | 400 invalid fields, 403 customer, 409 duplicate code |
| `GET /api/events` | JWT | None | 200 upcoming events | 401 missing/invalid token |
| `GET /api/events/search` | JWT | Optional filter query | 200 matching upcoming events | 400 invalid filters, 401 |
| `PUT /api/events/:id` | Admin | Full event fields | 200 updated event | 400, 403, 404, 409 duplicate code |
| `DELETE /api/events/:id` | Admin | None | 204 empty body | 403, 404, 409 event has bookings |
| `POST /api/events/:id/book` | JWT | `{"tickets":2}` | 201 confirmed booking | 400 invalid/started, 404, 409 insufficient seats |
| `POST /api/events/:id/add-seats` | Admin | `{"seats":50}` | 200 updated event | 400 invalid/overflow, 403, 404 |
| `GET /api/bookings/me` | JWT | None | 200 own bookings, including cancellations | 401 |
| `POST /api/bookings/:id/cancel` | Booking owner | None | 200 cancelled booking | 400 started, 403 wrong owner, 404, 409 repeat |

Event input fields are `eventCode`, `name`, `venue`, `category`, `startsAt` (ISO timestamp with timezone), `ticketPrice` (decimal string with at most two fractional digits), and `availableSeats` (nonnegative integer). Search combines optional `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, and `maxPrice`.

<details>
<summary><strong>Representative JSON requests and responses</strong></summary>

```text
// POST /api/auth/register
{"name":"Taylor Customer","email":"taylor@example.test","password":"a-private-password"}
// 201
{"id":42,"name":"Taylor Customer","email":"taylor@example.test","role":"customer"}

// POST /api/auth/login
{"email":"taylor@example.test","password":"a-private-password"}
// 200: token is shortened here and must be treated as a secret
{"token":"<signed-JWT>","user":{"id":42,"name":"Taylor Customer","email":"taylor@example.test","role":"customer"}}

// POST /api/events (admin) or PUT /api/events/:id (admin)
{"eventCode":"WINTER-JAZZ","name":"Winter Jazz","venue":"River Hall","category":"Music","startsAt":"2027-01-12T00:21:00.000Z","ticketPrice":"25.50","availableSeats":5}
// 201 or 200
{"id":7,"eventCode":"WINTER-JAZZ","name":"Winter Jazz","venue":"River Hall","category":"Music","startsAt":"2027-01-12T00:21:00.000Z","ticketPrice":"25.50","availableSeats":5}

// POST /api/events/:id/book
{"tickets":2}
// 201
{"id":19,"userId":42,"eventId":7,"tickets":2,"totalPrice":"51.00","bookedAt":"2026-12-13T11:00:00.000Z","status":"confirmed"}

// POST /api/events/:id/add-seats (admin)
{"seats":3}
// 200: event response includes the new availableSeats value

// GET /api/events and GET /api/events/search
// 200: arrays of event objects; search example:
// /api/events/search?name=Winter&venue=River&minPrice=20.00

// GET /api/bookings/me
// 200: array of own booking objects with nested event details

// POST /api/bookings/:id/cancel
// 200: booking object with "status":"cancelled"

// DELETE /api/events/:id
// 204: no response body
```

These examples use synthetic values and show response shapes; IDs, timestamps, and JWTs depend on the run. For errors, the API returns a JSON `error` message and the status shown in the table.

</details>

## Business rules

| Rule | Enforcement |
| --- | --- |
| Unique event code | MySQL unique index plus 409 mapping on create and update. |
| Ticket count and capacity | DTO requires a positive whole number; transaction rejects quantities above available seats without changing data. |
| Event start | Booking rejects events that have started; UI disables booking when started or sold out. |
| Booking history | Each booking stores owner, event, quantity, timestamp, status, and historical total. |
| Cancellation | Only the owner may cancel before start; cancellation changes status and returns seats once. |
| Concurrent seats | MySQL locks the event row before booking or adding seats. Cancellation locks event then booking in the same order. |
| Deletion integrity | Foreign keys prevent deleting an event that has any booking history. |

## Project structure

```text
.
├── backend/
│   ├── scripts/                 # Migration, database, and browser-server checks
│   ├── src/
│   │   ├── controllers/         # HTTP request and response handling
│   │   ├── database/migrations/ # Reversible MySQL schema changes
│   │   ├── dtos/                # Input validation
│   │   ├── entities/            # TypeORM table mapping
│   │   ├── middleware/          # JWT, roles, and safe errors
│   │   ├── repositories/        # Persistence queries
│   │   ├── services/            # Business rules and transactions
│   │   └── tests/               # Jest and Supertest
│   └── .env.example             # Non-secret configuration template
├── frontend/
│   ├── e2e/                     # Desktop/mobile Playwright journeys
│   ├── src/components/          # Event and booking cards
│   ├── src/                     # React app, API, date, and money helpers
│   └── tests/                   # Component tests
├── docs/
│   ├── screenshots/             # 20 real application captures
│   └── TEST_REPORT.md           # Executed verification evidence
├── prompts/                     # Original Codex JSONL files; see pending exports
├── REQUIREMENTS.md              # PDF requirement traceability
└── README.md
```

Generated `node_modules/`, `dist/`, coverage, browser results, credentials, and the local bundle are ignored by Git.

## Run locally

### 1. Prerequisites and source

Use Node.js 24, npm, MySQL 8, Git, and Chrome. The verified environment was Windows PowerShell with MySQL 8.0.46. The GitHub repository may be private, so assessors can use the supplied bundle without repository access:

```powershell
# With access to the private repository:
git clone https://github.com/Jittub45/Event-Ticket-Booking-System.git

# Or, using the supplied bundle in the current directory:
git clone .\Jitendra-Kumar.bundle Event-Ticket-Booking-System

Set-Location Event-Ticket-Booking-System
```

Choose **one** clone command. The bundle contains the committed history and current `main` branch. The assessment PDF and local database credentials are intentionally absent from Git. A historical signed URL in an original Codex transcript is disclosed below.

### 2. MySQL and backend

In a MySQL administrative session, create two separate databases:

```sql
CREATE DATABASE event_ticket_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE event_ticket_booking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

Give the account used in `backend/.env` permission to migrate and read/write these databases. From the repository root:

```powershell
Copy-Item backend/.env.example backend/.env
Set-Location backend
npm.cmd install
```

Edit the ignored `backend/.env`: set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=event_ticket_booking`, and `PORT=3000`. Use your own MySQL credentials. Generate a fresh JWT secret without printing it:

```powershell
$jwtBytes = New-Object byte[] 32
$jwtRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try { $jwtRng.GetBytes($jwtBytes) } finally { $jwtRng.Dispose() }
$jwtSecret = [Convert]::ToBase64String($jwtBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
$envFile = Resolve-Path -LiteralPath '.env'
$envText = [System.IO.File]::ReadAllText($envFile)
$envText = [regex]::Replace($envText, '(?m)^JWT_SECRET=.*$', 'JWT_SECRET=' + $jwtSecret)
[System.IO.File]::WriteAllText($envFile, $envText, [System.Text.UTF8Encoding]::new($false))
npm.cmd run build
node --env-file=.env ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
npm.cmd start
```

The API runs at `http://127.0.0.1:3000`. The backend refuses to start without a JWT secret of at least 32 bytes. For loopback MySQL hosts, the client permits RSA public-key retrieval when local password authentication requires it. Remote database hosts need trusted TLS or a pinned server key.

### 3. Frontend

In a second PowerShell terminal, from the repository root:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

Open the URL printed by Vite, normally `http://127.0.0.1:5173`. Vite proxies `/api` to port 3000. If the backend uses another port, set `$env:API_PROXY_TARGET = 'http://127.0.0.1:<port>'` before starting Vite. The Vercel build uses `VITE_API_BASE_URL` to call the Railway API across origins; Railway allows only the configured Vercel origin.

### 4. Admin provisioning

Public registration creates **customers only**. A trusted database operator must verify the intended account and promote it:

```sql
UPDATE users SET role = 'admin'
WHERE email = 'verified-admin@example.com' AND role = 'customer';
SELECT ROW_COUNT();
```

Replace the example email and require `ROW_COUNT()` to equal **1**. Log out and log in again to receive an admin-role token. Do not add a public admin registration route.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Backend cannot connect to MySQL | Confirm server, host/port, credentials, database privileges, and `DB_NAME`. Local password exchange is supported for loopback hosts. |
| Migration fails | Build the backend first; confirm the configured database exists and the account can create tables. |
| Backend rejects JWT configuration | Generate a fresh secret of at least 32 bytes in `backend/.env`. |
| Frontend API requests fail | Start the backend and verify Vite's `API_PROXY_TARGET` matches its port. |
| Browser tests cannot launch | Install Chrome; the Playwright config selects the installed `chrome` channel. |

## Testing and quality

| Check | Latest verified result |
| --- | --- |
| Backend Jest and Supertest | **167 / 167** across 12 suites |
| Frontend Vitest and React Testing Library | **20 / 20** across 3 suites |
| Playwright desktop/mobile customer and security journeys | **4 / 4** |
| Combined automated tests | **191 / 191** |
| Backend statements / branches / functions / lines | **93.45% / 87.83% / 94.23% / 94.43%** |
| Frontend statements / branches / functions / lines | **89.34% / 91.04% / 85.52% / 91.71%** |
| Backend and frontend builds; backend test TypeScript | Passed |
| Three migration apply/reverse round trip | Passed in a temporary database |
| Fresh-clone install, migrate, build, test, and startup | Passed on 2026-12-13 |

Run the backend suite and type check from `backend/` and the component suite from `frontend/`:

```powershell
# backend/
npm.cmd test -- --runInBand --coverage
npx.cmd tsc -p tsconfig.test.json --noEmit
node scripts/verify-migrations.cjs

# frontend/
npm.cmd run test:coverage
```

Browser tests use **only** `event_ticket_booking_test`. Start the built backend and frontend in separate terminals, then run the test:

```powershell
# Terminal 1, from backend/
npm.cmd run start:e2e

# Terminal 2, from frontend/
$env:API_PROXY_TARGET = 'http://127.0.0.1:3100'
npm.cmd run dev -- --host 127.0.0.1

# Terminal 3, from frontend/
npm.cmd run test:e2e
```

The backend test setup checks `DB_NAME=event_ticket_booking` before redirecting to the test database. Browser fixtures use unique synthetic IDs, verify absence before use, remove only records they created, and check row counts afterward. The last complete browser run preserved the test baseline at **25 users, 0 events, 0 bookings** and development at **2, 0, 0**. One preexisting test user of unknown origin was retained.

```mermaid
flowchart LR
    RED["RED<br/>write a failing behavior test"] --> GREEN["GREEN<br/>implement the smallest fix"]
    GREEN --> REFACTOR["REFACTOR<br/>simplify while tests stay green"]
    REFACTOR --> VERIFY["Run focused and full regression checks"]
    VERIFY --> RED
```

The [executed test report](docs/TEST_REPORT.md) records actual commands, coverage, database counts, and commit pairs. The initial login history has an exception disclosed below; the workflow diagram describes the intended and later verified cycles.

## Security and reliability

- Passwords are hashed with bcrypt. Public registration fixes the role to customer, and responses omit passwords and hashes.
- HS256 JWTs expire after one hour. Protected routes verify signatures and require a valid role; admin routes add role middleware. A role change takes effect for new tokens after login.
- The public demo administrator is seeded only when `PUBLIC_DEMO_ADMIN_ENABLED=true`. Its server-side writes are limited to unbooked `PLAY-` events, baseline events are protected, and a fixed window limits mutation volume. A dry-run-first reset removes only unbooked `PLAY-` fixtures; normal administrator rules are unaffected.
- DTOs validate IDs, timestamps with timezones, seat counts, decimal prices, and request shape. Database calls use TypeORM parameters; search wildcard characters are escaped.
- MySQL unique indexes and foreign keys protect email, event code, and booking references. Transactional row locks prevent overselling and double seat restoration.
- `backend/.env` is ignored; local database passwords and JWT secrets are not committed. Tests redirect to a separate database and preserve preexisting rows. A historical signed URL in the AI transcript is disclosed below.
- Production dependency audits reported **0 vulnerabilities**. The current full backend audit reported **19 moderate findings** in development-only transitive Jest tooling (`glob`/`minimatch` paths). No forced dependency upgrade was applied. The frontend full audit reported **0 vulnerabilities**.

## My AI Usage

**Tools and roles.** ChatGPT and OpenAI Codex assisted with assessment analysis, stack review, the initial scaffold, registration, login, and security review. They helped draft tests and implementation for TypeORM entities and migrations, validation, bcrypt, JWTs, and the layered backend. The developer selected the stack, set security and workflow constraints, created the local MySQL configuration, reviewed early phases, and approved the transition to autonomous work.

After that transition, Codex wrote and checked authorization, event management, search, booking, seat addition, booking history, cancellation, the frontend, and browser automation. Recorded debugging includes date validation, SQL search wildcards, booked-event deletion, cancellation confirmation, large-price precision, and local MySQL authentication. Codex ran builds, tests, database checks, dependency audits, Git operations, and the fresh-clone verification. All test and coverage figures above come from executed commands.

```mermaid
flowchart LR
    Developer["Developer<br/>stack, constraints, approvals, local setup"] --> ChatGPT["ChatGPT<br/>early analysis and supervised auth work"]
    Developer --> Codex["Codex<br/>supervised then autonomous implementation"]
    ChatGPT --> Codex
    Codex --> Evidence["RED / GREEN commits<br/>tests, browser runs, review"]
    Evidence --> Developer
    Developer -->|"authorizes broader scope"| Codex
```

**Benefits and limits observed in the record.** AI accelerated implementation and produced repeatable verification evidence, while human choices set scope and security requirements. The work also required correction after failures and honest disclosure of history that could not be made test-first retrospectively. The initial login RED and GREEN commits were separated **after** the GREEN implementation was completed locally; their order does not represent the original working sequence. Later failing regression tests were committed before fixes. Eight GitHub-generated merges (#1–#8) lack AI co-author trailers, and `02f1725` and `27d7929` have only one empty line before their trailers. Published history has not been rewritten.

> **Personal reflection pending.** The assessment requires the developer's own reflection on how AI affected the workflow. The factual account above does not replace it.

<details>
<summary><strong>Suggested reflection for the developer to edit and approve</strong></summary>

This is **unapproved draft wording**, not a statement attributed to the developer: “AI helped move from requirements to tests and implementation quickly, and the repeatable checks made it easier to catch mistakes. I still needed to make the design decisions, review the evidence, and correct issues revealed by tests. I would use the same approach again while keeping the original conversation history and limitations visible.” Replace it with your own account before submission.

</details>

The [`prompts/` directory](prompts/) contains one complete original-format Codex JSONL session with only permitted credential-field redactions and a snapshot of the currently active session. The active file must be refreshed after that session ends. Every assessment-related ChatGPT conversation must also be provided in its original export format or as a public share link; their count and titles cannot be verified from the local Codex store. The PDF permits redacting only credentials, personal information, and local file paths. Do not summarize, rewrite, or selectively omit conversations.

## Known limitations and evidence

| Item | Current status |
| --- | --- |
| Initial login TDD cycle | RED/GREEN split was retrospective; disclosed without changing history. |
| AI trailers | Eight historical merge commits lack trailers; two early commits have incorrect spacing. |
| Personal reflection and AI history | Developer reflection, ChatGPT exports, and final refresh of the active Codex session are outstanding. |
| Assessment receipt and originality | Root commit was 2026-12-11 11:55:36 +05:30; receipt timing and originality require the developer's confirmation. |
| Admin role changes | Existing JWTs retain their issued role until expiry; log in again after provisioning or changing a role. |
| Backend development dependencies | 19 moderate transitive Jest findings in the current audit; production dependencies have 0 reported findings. |
| Historical signed URL | The original 2026-12-11 Codex transcript included an AWS signed PDF URL with an access-key identifier, session token, and signature. It expired on 2026-12-10 at 20:24:17 UTC by its one-hour validity. No long-lived signing secret was found in that URL, and the expired link alone does not justify credential rotation. The current JSONL copy redacts only those fields; the earlier published Git blob remains because history was not rewritten. No request to the historical URL was made. |
| Deployment | Public customer and demo administrator workflows, mobile layout, API, and persistent Railway MySQL passed live checks. The PDF lists deployment as optional. See [deployment notes](docs/DEPLOYMENT.md). |
| Submission bundle | Local bundle is provisional until the missing mandatory material is added, committed, and the bundle is regenerated. |

**Supporting evidence:** [requirements traceability](REQUIREMENTS.md) · [executed test report](docs/TEST_REPORT.md) · [deployment notes](docs/DEPLOYMENT.md) · [20 application screenshots](docs/screenshots/) · [original Codex session files and pending export location](prompts/).
