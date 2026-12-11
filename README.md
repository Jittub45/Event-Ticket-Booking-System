# Event Ticket Booking System

This project is a full-stack event ticket booking system for the Incubyte TDD assessment. It will provide a REST API for events and bookings and a single-page application for users and administrators. Functionality is being developed through Red-Green-Refactor TDD. User registration is implemented; login, events, bookings, and their frontend screens are not yet implemented.

## Selected technology stack

- Backend: Node.js, TypeScript, Express.js, TypeORM, MySQL
- Frontend: React, TypeScript, Vite, HTML5, CSS3, Tailwind CSS
- Authentication: bcrypt password hashing for registration; JWT with Express middleware is planned
- Testing: Jest and Supertest; Postman testing is planned
- Version control and submission: Git and GitHub

The backend is organized into controllers, services, repositories, entities, DTOs, middleware, and tests.

## Initial setup

Requires Node.js and a MySQL database. Dependencies are installed separately in `backend/` and `frontend/` using `npm install`.

1. Copy `backend/.env.example` to `backend/.env` and provide local MySQL credentials. Set `DB_NAME=event_ticket_booking` for the development database.
2. Run `npm run build` in `backend/` and `frontend/` to compile each application.
3. From `backend/`, run `node --env-file=.env ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js` to apply the user-table migration to the configured database. Automatic schema synchronization is disabled.
4. Run `npm start` in `backend/` and `npm run dev` in `frontend/`.

For backend tests, create a separate `event_ticket_booking_test` database and run `npm test` from `backend/`. The test setup checks the development database name, switches to the test database, applies migrations there, and removes users created by the current test run. Tests must not run against the development database.

The only implemented route is `POST /api/auth/register`. Booking screens, application screenshots, and the final test report will be added when those deliverables exist.

## My AI Usage

ChatGPT (OpenAI Codex) has been used to read and analyse the assessment PDF, check the selected stack against it, create and verify the initial project scaffold, write the RED registration tests, implement and verify the GREEN registration code, and review and refactor registration. The AI assisted with the TypeORM entity and migration, request validation, bcrypt password hashing, repository/service/controller wiring, regression tests, and test debugging. This has helped organize the TDD workflow and check the database boundary; the implementation and test results were reviewed against the stated requirements. Commits involving AI must include the required co-author trailer.

The complete AI conversation history for this assessment must be exported or copied into `prompts/` exactly as required by the assessment before submission. The folder has been created; a conversation export has not yet been added.
