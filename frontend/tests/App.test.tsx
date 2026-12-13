import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

const customer = {
  id: 12,
  name: "Taylor Customer",
  email: "taylor@example.test",
  role: "customer",
};
const admin = {
  id: 13,
  name: "Avery Admin",
  email: "avery@example.test",
  role: "admin",
};
const event = {
  id: 23,
  eventCode: "JAZZ-23",
  name: "Evening Jazz",
  venue: "River Hall",
  category: "Music",
  startsAt: "2099-04-12T18:30:00.000Z",
  ticketPrice: "25.50",
  availableSeats: 5,
};
const booking = {
  id: 42,
  userId: 12,
  eventId: 23,
  tickets: 2,
  totalPrice: "51.00",
  bookedAt: "2099-04-01T12:00:00.000Z",
  status: "confirmed",
  event,
};

function json(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

let calls: {
  path: string;
  method: string;
  body?: unknown;
  authorization?: string;
}[];
let events = [event];
let bookings: (typeof booking)[] = [];
let account = customer;

beforeEach(() => {
  calls = [];
  events = [event];
  bookings = [];
  account = customer;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const path = String(input);
      const method = init?.method ?? "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({
        path,
        method,
        body,
        authorization:
          new Headers(init?.headers).get("Authorization") ?? undefined,
      });
      if (path === "/api/auth/register") return json(customer, 201);
      if (path === "/api/auth/login")
        return json({ token: "signed-token", user: account });
      if (path.startsWith("/api/events/search"))
        return json(
          events.filter((item) =>
            item.name
              .toLowerCase()
              .includes(
                new URLSearchParams(path.split("?")[1])
                  .get("name")
                  ?.toLowerCase() ?? "",
              ),
          ),
        );
      if (path === "/api/events" && method === "GET") return json(events);
      if (path === "/api/events" && method === "POST") {
        events = [...events, { ...event, ...body, id: 24 }];
        return json(events[1], 201);
      }
      if (path === "/api/events/23" && method === "PUT") {
        events = [{ ...event, ...body }];
        return json(events[0]);
      }
      if (path === "/api/events/23" && method === "DELETE") {
        events = [];
        return { ok: true, status: 204 } as Response;
      }
      if (path === "/api/events/23/add-seats") {
        events = [{ ...event, availableSeats: 8 }];
        return json(events[0]);
      }
      if (path === "/api/events/23/book") {
        bookings = [booking];
        events = [{ ...event, availableSeats: 3 }];
        return json(booking, 201);
      }
      if (path === "/api/bookings/me") return json(bookings);
      if (path === "/api/bookings/42/cancel") {
        bookings = [{ ...booking, status: "cancelled" }];
        events = [event];
        return json(bookings[0]);
      }
      return json({ error: "Missing mock." }, 404);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

async function login(email = customer.email) {
  render(<App />);
  if (account.role === "admin")
    fireEvent.click(screen.getByRole("button", { name: "Admin Login" }));
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "SecurePassword123!" },
  });
  fireEvent.click(screen.getByRole("button", { name: account.role === "admin" ? "Sign in as Administrator" : "Sign in as Customer" }));
  await screen.findByText("Evening Jazz");
}

describe("required frontend workflows", () => {
  it("registers a customer and shows a success message", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Taylor Customer" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: customer.email },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Register" }));
    expect(await screen.findByText(/account created/i)).toBeInTheDocument();
    expect(calls).toContainEqual(
      expect.objectContaining({
        path: "/api/auth/register",
        method: "POST",
        body: {
          name: "Taylor Customer",
          email: customer.email,
          password: "SecurePassword123!",
        },
      }),
    );
  });

  it("logs in, loads upcoming events using the JWT, and logs out", async () => {
    await login();
    expect(screen.getByText("River Hall")).toBeInTheDocument();
    expect(calls).toContainEqual(
      expect.objectContaining({
        path: "/api/events",
        authorization: "Bearer signed-token",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(screen.getByRole("button", { name: "Sign in as Customer" })).toBeInTheDocument();
  });

  it("searches by combined filters and clears them", async () => {
    await login();
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Jazz" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "River" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search events" }));
    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.path.includes("/api/events/search?") &&
            call.path.includes("name=Jazz") &&
            call.path.includes("venue=River"),
        ),
      ).toBe(true),
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByLabelText("Event name")).toHaveValue("");
  });

  it("books valid tickets, shows historical price, and cancels the booking", async () => {
    await login();
    fireEvent.change(screen.getByLabelText("Tickets for Evening Jazz"), {
      target: { value: "2" },
    });
    expect(screen.getByText("Total: $51.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Book Evening Jazz" }));
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
    expect(calls).toContainEqual(
      expect.objectContaining({
        path: "/api/events/23/book",
        method: "POST",
        body: { tickets: 2 },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "My bookings" }));
    expect(await screen.findByText("51.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    expect(calls.some((call) => call.path === "/api/bookings/42/cancel")).toBe(
      false,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm cancellation" }),
    );
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
    expect(
      calls.some(
        (call) =>
          call.path === "/api/bookings/42/cancel" && call.method === "POST",
      ),
    ).toBe(true);
  });

  it("disables booking when an event is sold out or started", async () => {
    events = [
      { ...event, availableSeats: 0 },
      {
        ...event,
        id: 25,
        name: "Past Jazz",
        startsAt: "2020-01-01T00:00:00.000Z",
      },
    ];
    await login();
    expect(
      screen.getByRole("button", { name: "Book Evening Jazz" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Book Past Jazz" }),
    ).toBeDisabled();
  });

  it("displays a large booking total without losing cents", async () => {
    events = [{ ...event, ticketPrice: "99999999.99", availableSeats: 100000001 }];
    await login();
    fireEvent.change(screen.getByLabelText("Tickets for Evening Jazz"), {
      target: { value: "100000001" },
    });
    expect(screen.getByText("Total: $10000000098999999.99")).toBeInTheDocument();
  });

  it("shows admin event management actions only for admin users", async () => {
    account = admin;
    await login(admin.email);
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Create event" }),
      ).toBeEnabled(),
    );
    expect(
      screen.getByRole("button", { name: "Create event" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Evening Jazz" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete Evening Jazz" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add seats to Evening Jazz" }),
    ).toBeInTheDocument();
  });

  it("shows backend errors without exposing the password", async () => {
    vi.mocked(fetch).mockImplementationOnce(async () =>
      json({ error: "Invalid credentials." }, 401),
    );
    render(<App />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "bad@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Secret-Do-Not-Show" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in as Customer" }));
    expect(await screen.findByText("Invalid credentials.")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("Secret-Do-Not-Show");
  });

  it("ends the session when a protected API request returns 401", async () => {
    await login();
    vi.mocked(fetch).mockImplementationOnce(async () =>
      json({ error: "Invalid or expired token." }, 401),
    );
    fireEvent.click(screen.getByRole("button", { name: "My bookings" }));
    expect(await screen.findByText(/session expired/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in as Customer" })).toBeInTheDocument();
  });

  it("creates an event using the admin API", async () => {
    account = admin;
    await login(admin.email);
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Create event" }),
      ).toBeEnabled(),
    );
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "THEATRE-24" },
    });
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Summer Theatre" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "City Stage" },
    });
    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "Theatre" },
    });
    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value: "2099-07-01T19:00" },
    });
    fireEvent.change(screen.getByLabelText("Ticket price"), {
      target: { value: "35.00" },
    });
    fireEvent.change(screen.getByLabelText("Available seats"), {
      target: { value: "40" },
    });
    expect(screen.getByLabelText("Date and time")).toHaveValue(
      "2099-07-01T19:00",
    );
    expect(screen.getByLabelText("Ticket price")).toHaveValue(35);
    expect(screen.getByLabelText("Available seats")).toHaveValue(40);
    expect(
      screen
        .getByRole("button", { name: "Create event" })
        .closest("form")
        ?.checkValidity(),
    ).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          path: "/api/events",
          method: "POST",
          body: expect.objectContaining({
            eventCode: "THEATRE-24",
            availableSeats: 40,
          }),
        }),
      ),
    );
    expect(await screen.findByText("Event created.")).toBeInTheDocument();
  });

  it("updates an event and adds seats using admin APIs", async () => {
    account = admin;
    await login(admin.email);
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit Evening Jazz" }),
    );
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Late Jazz" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save event" }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          path: "/api/events/23",
          method: "PUT",
          body: expect.objectContaining({ name: "Late Jazz" }),
        }),
      ),
    );
    fireEvent.change(screen.getByLabelText("Add seats"), {
      target: { value: "3" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Add seats to Late Jazz" }),
    );
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          path: "/api/events/23/add-seats",
          method: "POST",
          body: { seats: 3 },
        }),
      ),
    );
  });

  it("asks before deleting an event", async () => {
    account = admin;
    await login(admin.email);
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    const confirm = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    fireEvent.click(
      await screen.findByRole("button", { name: "Delete Evening Jazz" }),
    );
    expect(calls.some((call) => call.method === "DELETE")).toBe(false);
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Evening Jazz" }),
    );
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({ path: "/api/events/23", method: "DELETE" }),
      ),
    );
    expect(confirm).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });
});
