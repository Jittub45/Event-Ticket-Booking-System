import { FormEvent, useState } from "react";
import {
  ApiError,
  api,
  BookingRecord,
  EventInput,
  EventRecord,
  User,
} from "./api";
import { formatBookingTotal, formatMoney } from "./money";

type Page = "events" | "bookings" | "admin";
type Filters = {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
};
const emptyFilters: Filters = {
  name: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
};
const emptyEvent: EventInput = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  startsAt: "",
  ticketPrice: "",
  availableSeats: 0,
};
const future = (date: string) => new Date(date).getTime() > Date.now();
const when = (date: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

export default function App() {
  const [registering, setRegistering] = useState(false);
  const [page, setPage] = useState<Page>("events");
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [seatInputs, setSeatInputs] = useState<Record<number, number>>({});
  const [eventInput, setEventInput] = useState<EventInput>(emptyEvent);
  const [editing, setEditing] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function logOut(message = "") {
    setToken("");
    setUser(null);
    setEvents([]);
    setBookings([]);
    setPassword("");
    setPage("events");
    setNotice(message);
    setError("");
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401 && token)
        logOut("Your session expired. Please log in again.");
      else
        setError(
          cause instanceof Error
            ? cause.message
            : "Something went wrong. Please try again.",
        );
    } finally {
      setBusy(false);
    }
  }
  async function loadEvents(authToken = token, search?: Filters) {
    const params = new URLSearchParams();
    if (search)
      Object.entries(search).forEach(([key, value]) => {
        if (value)
          params.set(
            key,
            key.startsWith("date") ? new Date(value).toISOString() : value,
          );
      });
    setEvents(
      await api<EventRecord[]>(
        search ? `/events/search?${params}` : "/events",
        authToken,
      ),
    );
  }
  function auth(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (new TextEncoder().encode(password).length > 72)
        throw new Error("Password must be at most 72 UTF-8 bytes.");
      if (registering) {
        await api<User>("/auth/register", undefined, "POST", {
          name: name.trim(),
          email: email.trim(),
          password,
        });
        setPassword("");
        setRegistering(false);
        setNotice("Account created. Log in to continue.");
      } else {
        const result = await api<{ token: string; user: User }>(
          "/auth/login",
          undefined,
          "POST",
          { email: email.trim(), password },
        );
        setToken(result.token);
        setUser(result.user);
        setPassword("");
        await loadEvents(result.token);
      }
    });
  }
  function go(next: Page) {
    if (next === "admin" && user?.role !== "admin") return;
    setPage(next);
    if (next === "bookings")
      void run(async () =>
        setBookings(await api<BookingRecord[]>("/bookings/me", token)),
      );
    else void run(async () => loadEvents());
  }
  function book(item: EventRecord) {
    const tickets = quantities[item.id] ?? 1;
    if (
      !Number.isSafeInteger(tickets) ||
      tickets < 1 ||
      tickets > item.availableSeats ||
      !future(item.startsAt)
    )
      return;
    void run(async () => {
      await api<BookingRecord>(`/events/${item.id}/book`, token, "POST", {
        tickets,
      });
      setNotice("Booking confirmed. View it in My bookings.");
      await loadEvents();
    });
  }
  function cancel(item: BookingRecord) {
    void run(async () => {
      await api<BookingRecord>(`/bookings/${item.id}/cancel`, token, "POST");
      setConfirmingId(null);
      setNotice("Booking cancelled. Your seats have been restored.");
      setBookings(await api<BookingRecord[]>("/bookings/me", token));
    });
  }
  function saveEvent(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const body = {
        ...eventInput,
        startsAt: new Date(eventInput.startsAt).toISOString(),
        availableSeats: Number(eventInput.availableSeats),
      };
      await api<EventRecord>(
        editing ? `/events/${editing}` : "/events",
        token,
        editing ? "PUT" : "POST",
        body,
      );
      setNotice(editing ? "Event updated." : "Event created.");
      setEditing(null);
      setEventInput(emptyEvent);
      await loadEvents();
    });
  }
  function addSeats(item: EventRecord) {
    const seats = seatInputs[item.id] ?? 0;
    if (!Number.isSafeInteger(seats) || seats < 1) {
      setError("Enter a positive whole number of seats.");
      return;
    }
    void run(async () => {
      await api<EventRecord>(`/events/${item.id}/add-seats`, token, "POST", {
        seats,
      });
      setNotice("Seats added.");
      await loadEvents();
    });
  }
  function removeEvent(item: EventRecord) {
    if (
      !window.confirm(
        `Delete ${item.name}? Events with bookings cannot be deleted.`,
      )
    )
      return;
    void run(async () => {
      await api<void>(`/events/${item.id}`, token, "DELETE");
      setNotice("Event deleted.");
      await loadEvents();
    });
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <button className="brand" onClick={() => user && go("events")}>
            <span className="brand-mark">E</span> Evently
            <span className="accent">.</span>
          </button>
          {user && (
            <nav aria-label="Main navigation">
              <button onClick={() => go("events")}>Explore</button>
              <button onClick={() => go("bookings")}>My bookings</button>
              {user.role === "admin" && (
                <button onClick={() => go("admin")}>Admin</button>
              )}
              <button onClick={() => logOut()}>Log out</button>
            </nav>
          )}
        </div>
      </header>
      <main className="site-main">
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!user ? (
          <div className="auth-layout">
            <div className="hero">
              <p className="eyebrow">YOUR NEXT EXPERIENCE STARTS HERE</p>
              <h1>
                Make room for <em>memorable</em> moments.
              </h1>
              <p>
                Discover upcoming events, reserve your seats, and keep every
                booking in one easy place.
              </p>
              <div className="hero-pills">
                <span>Discover events</span>
                <span>Reserve with confidence</span>
                <span>Manage bookings</span>
              </div>
            </div>
            <section
              className="auth-card"
              aria-label={registering ? "Registration" : "Login"}
            >
              <p className="eyebrow">WELCOME TO EVENTLY</p>
              <h2>{registering ? "Create your account" : "Welcome back"}</h2>
              <p>
                {registering
                  ? "Join us and find your next great event."
                  : "Log in to explore what is coming up."}
              </p>
              <form onSubmit={auth}>
                {registering && (
                  <label className="field">
                    Name
                    <input
                      required
                      maxLength={255}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                )}
                <label className="field">
                  Email
                  <input
                    required
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <label className="field">
                  Password
                  <input
                    required
                    type="password"
                    autoComplete={
                      registering ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
                <button className="primary" disabled={busy} type="submit">
                  {busy ? "Please wait…" : registering ? "Register" : "Log in"}
                </button>
              </form>
              <p className="auth-switch">
                {registering ? "Already have an account?" : "New here?"}{" "}
                <button
                  onClick={() => {
                    setRegistering(!registering);
                    setError("");
                    setPassword("");
                  }}
                >
                  {registering ? "Log in instead" : "Create account"}
                </button>
              </p>
            </section>
          </div>
        ) : (
          <>
            <div className="page-heading">
              <div>
                <p className="eyebrow">
                  {page === "events"
                    ? "EXPLORE WHAT IS NEXT"
                    : page === "bookings"
                      ? "YOUR TICKETS"
                      : "EVENT MANAGEMENT"}
                </p>
                <h1>
                  {page === "events"
                    ? "Upcoming events"
                    : page === "bookings"
                      ? "My bookings"
                      : "Admin dashboard"}
                </h1>
                <p>
                  {page === "events"
                    ? "Find your next favourite experience."
                    : page === "bookings"
                      ? "Every reservation, all in one place."
                      : "Create and manage experiences for everyone."}
                </p>
              </div>
              <span className="hello">Hello, {user.name}</span>
            </div>
            {busy && <p role="status">Loading…</p>}
            {page === "events" && (
              <>
                <form
                  className="filter-card"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(async () => loadEvents(token, filters));
                  }}
                >
                  <div className="filter-grid">
                    {(["name", "venue", "category"] as const).map((key) => (
                      <label className="field" key={key}>
                        {key === "name"
                          ? "Event name"
                          : key === "venue"
                            ? "Venue"
                            : "Category"}
                        <input
                          value={filters[key]}
                          onChange={(e) =>
                            setFilters({ ...filters, [key]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                    {(["dateFrom", "dateTo"] as const).map((key) => (
                      <label className="field" key={key}>
                        {key === "dateFrom" ? "From date" : "To date"}
                        <input
                          type="datetime-local"
                          value={filters[key]}
                          onChange={(e) =>
                            setFilters({ ...filters, [key]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                    {(["minPrice", "maxPrice"] as const).map((key) => (
                      <label className="field" key={key}>
                        {key === "minPrice" ? "Min price" : "Max price"}
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={filters[key]}
                          onChange={(e) =>
                            setFilters({ ...filters, [key]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <div className="actions">
                    <button className="primary" type="submit" disabled={busy}>
                      Search events
                    </button>
                    <button
                      className="secondary"
                      type="button"
                      onClick={() => {
                        setFilters(emptyFilters);
                        void run(async () => loadEvents());
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                </form>
                {events.length === 0 ? (
                  <div className="empty">
                    <h2>No events found</h2>
                    <p>Try adjusting your filters or check back soon.</p>
                  </div>
                ) : (
                  <div className="event-grid">
                    {events.map((item) => (
                      <article key={item.id} className="event-card">
                        <div className="event-art">
                          <span>{item.category}</span>
                          <b aria-hidden="true">✦</b>
                        </div>
                        <div className="event-body">
                          <p className="event-date">{when(item.startsAt)}</p>
                          <h2>{item.name}</h2>
                          <p>{item.venue}</p>
                          <div className="event-meta">
                            <div>
                              <small>From</small>
                              <strong>${formatMoney(item.ticketPrice)}</strong>
                            </div>
                            <span>{item.availableSeats} seats left</span>
                          </div>
                          <div className="book-row">
                            <label className="field">
                              Tickets for {item.name}
                              <input
                                type="number"
                                min="1"
                                max={item.availableSeats}
                                step="1"
                                value={quantities[item.id] ?? 1}
                                onChange={(e) =>
                                  setQuantities({
                                    ...quantities,
                                    [item.id]: Number(e.target.value),
                                  })
                                }
                              />
                            </label>
                            <div>
                              <small>
                                Total: $
                                {formatBookingTotal(
                                  item.ticketPrice,
                                  quantities[item.id] ?? 1,
                                )}
                              </small>
                              <button
                                className="primary"
                                disabled={
                                  busy ||
                                  !future(item.startsAt) ||
                                  item.availableSeats < 1 ||
                                  !Number.isInteger(quantities[item.id] ?? 1) ||
                                  (quantities[item.id] ?? 1) < 1 ||
                                  (quantities[item.id] ?? 1) >
                                    item.availableSeats
                                }
                                onClick={() => book(item)}
                              >
                                Book {item.name}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
            {page === "bookings" &&
              (bookings.length === 0 ? (
                <div className="empty">
                  <h2>No bookings yet</h2>
                  <p>Explore events to reserve your first seat.</p>
                  <button className="primary" onClick={() => go("events")}>
                    Explore events
                  </button>
                </div>
              ) : (
                <div className="booking-list">
                  {bookings.map((item) => (
                    <article className="booking-card" key={item.id}>
                      <div>
                        <span className={`status ${item.status}`}>
                          {item.status}
                        </span>
                        <h2>{item.event.name}</h2>
                        <p>
                          {item.event.venue} · {when(item.event.startsAt)}
                        </p>
                        <p>
                          {item.tickets}{" "}
                          {item.tickets === 1 ? "ticket" : "tickets"} · Booked{" "}
                          {when(item.bookedAt)}
                        </p>
                      </div>
                      <div className="booking-total">
                        <small>Total paid</small>
                        <strong>{formatMoney(item.totalPrice)}</strong>
                        {item.status === "confirmed" &&
                          future(item.event.startsAt) &&
                          (confirmingId === item.id ? (
                            <div className="cancel-confirm">
                              <p>
                                Cancel this booking and restore {item.tickets}{" "}
                                {item.tickets === 1 ? "seat" : "seats"}?
                              </p>
                              <button
                                className="secondary"
                                disabled={busy}
                                onClick={() => setConfirmingId(null)}
                              >
                                Keep booking
                              </button>
                              <button
                                className="primary"
                                disabled={busy}
                                onClick={() => cancel(item)}
                              >
                                Confirm cancellation
                              </button>
                            </div>
                          ) : (
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() => setConfirmingId(item.id)}
                            >
                              Cancel booking
                            </button>
                          ))}
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            {page === "admin" && user.role === "admin" && (
              <div className="admin-grid">
                <section className="admin-form">
                  <h2>{editing ? "Edit event" : "Create event"}</h2>
                  <form onSubmit={saveEvent}>
                    {(["eventCode", "name", "venue", "category"] as const).map(
                      (key) => (
                        <label className="field" key={key}>
                          {key === "eventCode"
                            ? "Event code"
                            : key[0].toUpperCase() + key.slice(1)}
                          <input
                            required
                            value={eventInput[key]}
                            onChange={(e) =>
                              setEventInput({
                                ...eventInput,
                                [key]: e.target.value,
                              })
                            }
                          />
                        </label>
                      ),
                    )}
                    <label className="field">
                      Date and time
                      <input
                        required
                        type="datetime-local"
                        value={eventInput.startsAt}
                        onChange={(e) =>
                          setEventInput({
                            ...eventInput,
                            startsAt: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      Ticket price
                      <input
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={eventInput.ticketPrice}
                        onChange={(e) =>
                          setEventInput({
                            ...eventInput,
                            ticketPrice: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      Available seats
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        value={eventInput.availableSeats}
                        onChange={(e) =>
                          setEventInput({
                            ...eventInput,
                            availableSeats: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <div className="actions">
                      <button className="primary" disabled={busy} type="submit">
                        {editing ? "Save event" : "Create event"}
                      </button>
                      {editing && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() => {
                            setEditing(null);
                            setEventInput(emptyEvent);
                          }}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                  </form>
                </section>
                <section>
                  <h2>Manage events</h2>
                  {events.length === 0 ? (
                    <div className="empty">No events to manage.</div>
                  ) : (
                    events.map((item) => (
                      <article className="manage-card" key={item.id}>
                        <small>{item.eventCode}</small>
                        <h3>{item.name}</h3>
                        <p>
                          {item.venue} · {when(item.startsAt)} ·{" "}
                          {item.availableSeats} seats · $
                          {formatMoney(item.ticketPrice)}
                        </p>
                        <div className="actions">
                          <button
                            className="secondary"
                            onClick={() => {
                              setEditing(item.id);
                              setEventInput({
                                eventCode: item.eventCode,
                                name: item.name,
                                venue: item.venue,
                                category: item.category,
                                startsAt: new Date(item.startsAt)
                                  .toISOString()
                                  .slice(0, 16),
                                ticketPrice: item.ticketPrice,
                                availableSeats: item.availableSeats,
                              });
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                          >
                            Edit {item.name}
                          </button>
                          <button
                            className="secondary"
                            onClick={() => removeEvent(item)}
                          >
                            Delete {item.name}
                          </button>
                          <label className="field seat-input">
                            Add seats
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={seatInputs[item.id] ?? ""}
                              onChange={(e) =>
                                setSeatInputs({
                                  ...seatInputs,
                                  [item.id]: Number(e.target.value),
                                })
                              }
                            />
                          </label>
                          <button
                            className="primary"
                            onClick={() => addSeats(item)}
                          >
                            Add seats to {item.name}
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>
      <footer>Evently · Find your next moment</footer>
    </div>
  );
}
