import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const require = createRequire(import.meta.url);
const mysql = require("../../backend/node_modules/mysql2/promise");
const bcrypt = require("../../backend/node_modules/bcrypt");
const secretPassword = "E2eTestPassword123!";

test("customer and admin journeys use the live API and isolated MySQL database", async ({
  page,
}, testInfo) => {
  process.loadEnvFile(resolve("..", "backend", ".env"));
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "event_ticket_booking_test",
    timezone: "Z",
  });
  const suffix = randomUUID().slice(0, 12);
  const adminEmail = `e2e-admin-${suffix}@example.test`;
  const customerEmail = `e2e-customer-${suffix}@example.test`;
  const eventCode = `E2E-${suffix}`;
  const secondCode = `E2E-SECOND-${suffix}`;
  let uniqueIdentifiersConfirmed = false;
  const [beforeCountRows] = await connection.query(
    "SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM events) AS events, (SELECT COUNT(*) FROM bookings) AS bookings",
  );
  const screenshotDir = resolve("..", "docs", "screenshots");
  const shot = async (name: string) => {
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({
      path: resolve(screenshotDir, `${testInfo.project.name}-${name}.png`),
      fullPage: true,
    });
  };

  async function trackEvent(code: string) {
    const [rows] = await connection.query(
      "SELECT id FROM events WHERE event_code = ?",
      [code],
    );
    if (rows.length !== 1)
      throw new Error(`Could not identify test event ${code}.`);
  }
  try {
    const [preexistingUsers] = await connection.query(
      "SELECT id FROM users WHERE email IN (?, ?)",
      [adminEmail, customerEmail],
    );
    const [preexistingEvents] = await connection.query(
      "SELECT id FROM events WHERE event_code IN (?, ?)",
      [eventCode, secondCode],
    );
    if (preexistingUsers.length || preexistingEvents.length)
      throw new Error("Generated fixture identifiers already exist.");
    uniqueIdentifiersConfirmed = true;
    const hash = await bcrypt.hash(secretPassword, 12);
    const [adminInsert] = await connection.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
      ["Avery Admin", adminEmail, hash, "admin"],
    );
    if (!adminInsert.insertId)
      throw new Error("Admin fixture insertion did not return an ID.");
    await page.goto("/");
    await shot("login");
    await page.getByRole("button", { name: "Admin Login" }).click();
    await page.getByLabel("Email").fill(adminEmail);
    await page.getByLabel("Password", { exact: true }).fill(secretPassword);
    await page.getByRole("button", { name: "Sign in as Administrator" }).click();
    await expect(
      page.getByRole("heading", { name: "Admin dashboard" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Admin", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Admin dashboard" }),
    ).toBeVisible();
    await page.getByLabel("Event code").fill(eventCode);
    await page.getByLabel("Name", { exact: true }).fill("Winter Jazz");
    await page.getByLabel("Venue", { exact: true }).fill("River Hall");
    await page.getByLabel("Category", { exact: true }).fill("Music");
    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16);
    await page.getByLabel("Date and time").fill(futureDate);
    await page.getByLabel("Ticket price").fill("25.50");
    await page.getByLabel("Available seats").fill("5");
    await page
      .getByRole("button", { name: "Create event", exact: true })
      .click();
    await expect(page.getByText("Event created.")).toBeVisible();
    await trackEvent(eventCode);
    await shot("admin-dashboard");

    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("button", { name: "Create account" }).click();
    await shot("registration");
    await page.getByLabel("Name", { exact: true }).fill("Taylor Customer");
    await page.getByLabel("Email").fill(customerEmail);
    await page.getByLabel("Password", { exact: true }).fill(secretPassword);
    await page.getByRole("button", { name: "Register" }).click();
    await expect(page.getByText(/account created/i)).toBeVisible();
    const [registered] = await connection.query(
      "SELECT id FROM users WHERE email = ?",
      [customerEmail],
    );
    if (registered.length !== 1)
      throw new Error("Could not identify registered test customer.");
    await page.getByLabel("Email").fill(customerEmail);
    await page.getByLabel("Password", { exact: true }).fill(secretPassword);
    await page.getByRole("button", { name: "Sign in as Customer" }).click();
    await expect(
      page.getByRole("heading", { name: "Winter Jazz" }),
    ).toBeVisible();
    await shot("event-dashboard");
    await page.getByLabel("Event name").fill("Winter");
    await page.getByLabel("Venue").fill("River");
    await page.getByRole("button", { name: "Search events" }).click();
    await expect(
      page.getByRole("heading", { name: "Winter Jazz" }),
    ).toBeVisible();
    await shot("search-filters");
    await page.getByLabel("Tickets for Winter Jazz").fill("2");
    await page.getByRole("button", { name: "Book Winter Jazz" }).click();
    await expect(page.getByText(/booking confirmed/i)).toBeVisible();
    await shot("ticket-booking");
    await page.getByRole("button", { name: "My bookings" }).click();
    await expect(page.getByText("51.00")).toBeVisible();
    await shot("my-bookings");
    await page.getByRole("button", { name: "Cancel booking" }).click();
    await page.getByRole("button", { name: "Confirm cancellation" }).click();
    await expect(page.getByText(/booking cancelled/i)).toBeVisible();
    await expect(page.locator(".status.cancelled")).toBeVisible();
    const [restored] = await connection.query(
      "SELECT available_seats FROM events WHERE event_code = ?",
      [eventCode],
    );
    expect(restored[0].available_seats).toBe(5);
    await shot("cancelled-booking");

    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("button", { name: "Admin Login" }).click();
    await page.getByLabel("Email").fill(adminEmail);
    await page.getByLabel("Password", { exact: true }).fill(secretPassword);
    await page.getByRole("button", { name: "Sign in as Administrator" }).click();
    await page.getByRole("button", { name: "Admin", exact: true }).click();
    await page.getByLabel("Event code").fill(secondCode);
    await page.getByLabel("Name", { exact: true }).fill("Spring Stage");
    await page.getByLabel("Venue", { exact: true }).fill("Garden Hall");
    await page.getByLabel("Category", { exact: true }).fill("Theatre");
    await page.getByLabel("Date and time").fill(futureDate);
    await page.getByLabel("Ticket price").fill("18.00");
    await page.getByLabel("Available seats").fill("4");
    await page
      .getByRole("button", { name: "Create event", exact: true })
      .click();
    await expect(page.getByText("Event created.")).toBeVisible();
    await trackEvent(secondCode);
    await page.getByRole("button", { name: "Edit Spring Stage" }).click();
    await page.getByLabel("Name", { exact: true }).fill("Late Stage");
    await page.getByRole("button", { name: "Save event" }).click();
    await expect(
      page.getByRole("heading", { name: "Late Stage" }),
    ).toBeVisible();
    await page
      .locator(".manage-card")
      .filter({ has: page.getByRole("heading", { name: "Late Stage" }) })
      .getByLabel("Add seats")
      .fill("3");
    await page.getByRole("button", { name: "Add seats to Late Stage" }).click();
    await expect(page.getByText("7 seats", { exact: false })).toBeVisible();
    await shot("admin-updated-event");
    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByLabel("Email").fill(customerEmail);
    await page.getByLabel("Password", { exact: true }).fill(secretPassword);
    await page.getByRole("button", { name: "Sign in as Customer" }).click();
    await expect(
      page.getByRole("heading", { name: "Late Stage" }),
    ).toBeVisible();
    await expect(page.getByText("7 seats left")).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("button", { name: "Admin Login" }).click();
    await page.getByLabel("Email").fill(adminEmail);
    await page.getByLabel("Password", { exact: true }).fill(secretPassword);
    await page.getByRole("button", { name: "Sign in as Administrator" }).click();
    await page.getByRole("button", { name: "Admin", exact: true }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete Late Stage" }).click();
    await expect(page.getByText("Event deleted.")).toBeVisible();
    const [removed] = await connection.query(
      "SELECT id FROM events WHERE event_code = ?",
      [secondCode],
    );
    expect(removed.length).toBe(0);
  } finally {
    try {
      if (uniqueIdentifiersConfirmed) {
        const [eventRows] = await connection.query(
          "SELECT id FROM events WHERE event_code IN (?, ?)",
          [eventCode, secondCode],
        );
        const eventIds: number[] = eventRows.map(
          (row: { id: number }) => row.id,
        );
        if (eventIds.length) {
          const marks = eventIds.map(() => "?").join(",");
          await connection.query(
            `DELETE FROM bookings WHERE event_id IN (${marks})`,
            eventIds,
          );
          await connection.query(
            `DELETE FROM events WHERE id IN (${marks})`,
            eventIds,
          );
        }
        const [userRows] = await connection.query(
          "SELECT id FROM users WHERE email IN (?, ?)",
          [adminEmail, customerEmail],
        );
        const userIds: number[] = userRows.map((row: { id: number }) => row.id);
        if (userIds.length) {
          const marks = userIds.map(() => "?").join(",");
          await connection.query(
            `DELETE FROM users WHERE id IN (${marks})`,
            userIds,
          );
        }
        const [afterCountRows] = await connection.query(
          "SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM events) AS events, (SELECT COUNT(*) FROM bookings) AS bookings",
        );
        expect(afterCountRows[0]).toEqual(beforeCountRows[0]);
      }
    } finally {
      await connection.end();
    }
  }
});
