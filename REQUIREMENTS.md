# Assessment requirements traceability

Source: all four pages of `docs/Event Ticket Booking System Incubyte Assessment.pdf`. This checklist tracks the PDF requirements. Additional security and testing goals in the project brief are tracked separately in development tests and the final report. The assessment PDF itself is not committed.

Status key: **verified** means implemented and exercised by a recorded test; **pending** means not yet verified. Commit IDs refer to the history already on `main` unless updated in a later feature branch.

| PDF requirement (mandatory unless stated) | Implementation | Verification | Commit | Status |
| --- | --- | --- | --- | --- |
| Backend REST API using one permitted technology; persistent database | `backend/src/app.ts`, `backend/src/database/data-source.ts` (Node.js, TypeScript, Express, MySQL, TypeORM) | Existing 50 Jest/Supertest tests use MySQL test database | `604fbf4`, `188de74` | Verified for existing routes |
| Register and log in; token authentication for protected routes | `backend/src/controllers/auth.controller.ts`, `backend/src/services/login.service.ts`, `backend/src/middleware/authentication.ts` | Registration, login and middleware tests; 96 backend tests passed during event management | `604fbf4`, `188de74`, `32bb71f` | Verified for implemented protected routes |
| `POST /api/auth/register`, `POST /api/auth/login` | `backend/src/app.ts` | 50 Jest/Supertest tests passed at login merge | `604fbf4`, `188de74` | Verified |
| Admin event create, update, delete; upcoming event list; event search by name, venue, category, date range, price range | `backend/src/controllers/event.controller.ts`, `backend/src/services/event.service.ts`, `backend/src/repositories/event.repository.ts` | `backend/src/tests/events.test.ts`, `event-search.test.ts`; 115 backend tests passed | `2c771d6`, `f69c87d`, `99339b5`, `b73175c` | Verified in test database |
| Event fields: unique ID, code, name, venue, category, date/time, ticket price, available seats | `backend/src/entities/event.entity.ts`, `backend/src/database/migrations/20261211000001-create-events.ts` | Event create/persistence tests; 96 backend tests passed | `2c771d6`, `f69c87d` | Verified in test database |
| Unique event code; clear duplicate error on create and update | `backend/src/services/event.service.ts`, events migration unique index | Create/update duplicate tests | `2c771d6` | Verified in test database |
| Protected booking endpoint; positive whole ticket count within available seats; invalid requests leave seats unchanged | `backend/src/controllers/booking.controller.ts`, `backend/src/services/booking.service.ts` | `backend/src/tests/booking.test.ts`; 130 backend tests passed | `47e7cfd`, `30ec498` | Verified in test database |
| Reject booking past events | `backend/src/services/booking.service.ts` | Past-event test in `backend/src/tests/booking.test.ts` | `30ec498` | Verified |
| Save booking with user, event, quantity, historical total price, timestamp, confirmed/cancelled status | `backend/src/entities/booking.entity.ts`, `backend/src/database/migrations/20261211000002-create-bookings.ts`, `backend/src/services/booking.service.ts` | Booking persistence, historical price, history and cancellation tests; 150 backend tests passed | `30ec498`, `9b4cc5c` | Verified in test database |
| Admin add-seats endpoint | `backend/src/services/event.service.ts`, `backend/src/controllers/event.controller.ts` | `backend/src/tests/add-seats.test.ts`; concurrent addition test | `ecfaa6c`, `2092f1f` | Verified in test database |
| Logged-in user's booking history | `backend/src/repositories/booking.repository.ts`, `backend/src/controllers/booking.controller.ts` | `backend/src/tests/booking-management.test.ts`; owner isolation and historical price tests | `ea57d68`, `9b4cc5c` | Verified in test database |
| Owner-only cancellation before event start; restore seats; no second cancellation | `backend/src/services/booking.service.ts` | `backend/src/tests/booking-management.test.ts`; owner, time, repeat, and concurrency tests | `ea57d68`, `9b4cc5c` | Verified in test database |
| React SPA using HTML5, CSS3, Tailwind; responsive and visually appealing | `frontend/` scaffold only | Frontend build and browser verification pending | Initial scaffold | Pending |
| Registration and login forms; upcoming events dashboard; search/filter; quantity-based booking with disabled state for sold-out/started events; My Bookings with eligible cancellation; admin event and seat forms | Pending | Pending | Pending | Pending |
| Tests before functionality with visible Red-Green-Refactor history, especially backend; meaningful high coverage | Existing registration and login tests | Login initial RED/GREEN separation disclosed as retrospective; later regression RED 42 pass/8 fail then GREEN 50 pass | `3829bde`, `b98ce8f`, `73ecd60` | Partial; continue genuine TDD |
| Clean readable maintainable code, SOLID, meaningful comments and names | Existing layered authentication code; other features pending | Review each feature | Existing auth commits | Partial |
| Git with frequent descriptive commits | Repository history | `git log` | Existing history | In progress |
| Co-author trailer on every AI-assisted commit with two empty lines before trailer | Existing six login feature commits | Trailer and spacing verified during PR #2 review | `f95afc0` through `73ecd60` | In progress |
| README `My AI Usage`: tools, use and reflection on workflow | `README.md` | Review for accuracy; user's personal reflection pending | `bb284ac`, `73ecd60` | Partial |
| Public repository link **or** Git bundle link | Private repo retained; bundle pending | `git bundle verify` pending | Pending | Pending |
| Comprehensive README: project, local backend/frontend setup, actual application screenshots, AI usage | `README.md` partial | Final review pending | Existing auth commits | Partial |
| Test report with executed results | Pending | Pending | Pending | Pending |
| Complete unedited AI histories for **every** assessment session in root `prompts/` or public share links; permitted redactions only | `prompts/` empty; original exports unavailable in workspace | Verify each export at handover | Pending | Pending; user export needed |
| Fresh kata repository; first commit after assessment receipt; no copied third-party code | Existing repository | Assessment receipt date and originality require final verification | Existing history | Pending verification |

Optional PDF item: a deployed live application link earns brownie points. Deployment is not required for completion.

Submission path chosen: keep the repository private and create `<full-name>.bundle` from all committed refs; verify it before the user uploads it. The PDF specifies a public GitHub link as the alternative. Uploading or submitting remains the user's action.
