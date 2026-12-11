# Event Ticket Booking System

This project is a full-stack event ticket booking system for the Incubyte TDD assessment. It will provide a REST API for events and bookings and a single-page application for users and administrators. Business functionality has not been implemented yet; it will be developed through Red-Green-Refactor TDD.

## Selected technology stack

- Backend: Node.js, TypeScript, Express.js, TypeORM, MySQL
- Frontend: React, TypeScript, Vite, HTML5, CSS3, Tailwind CSS
- Authentication (planned): JWT with Express middleware
- Testing (planned): Jest, Supertest, Postman
- Version control and submission: Git and GitHub

The backend is organized into controllers, services, repositories, entities, DTOs, middleware, and tests.

## Initial setup

Requires Node.js and a MySQL database. Dependencies are installed separately in `backend/` and `frontend/` using `npm install`.

1. Copy `backend/.env.example` to `backend/.env` and provide local MySQL credentials.
2. Run `npm run build` in `backend/` and `frontend/` to compile each application.
3. Run `npm start` in `backend/` after configuring MySQL, and `npm run dev` in `frontend/`.

There are no API routes or booking screens yet. Application screenshots and a test report will be added when those deliverables exist.

## My AI Usage

ChatGPT (OpenAI Codex) has been used to read and analyse the assessment PDF, check the selected stack against it, and create and verify this initial project scaffold. No business functionality has been generated. Future AI-assisted work, if any, will be documented here, and commits involving AI will include the required co-author trailer.

The complete AI conversation history for this assessment must be exported or copied into `prompts/` exactly as required by the assessment before submission. The folder has been created; a conversation export has not yet been added.
