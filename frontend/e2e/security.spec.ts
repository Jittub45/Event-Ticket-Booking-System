import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const require = createRequire(import.meta.url);
const mysql = require("../../backend/node_modules/mysql2/promise");
const bcrypt = require("../../backend/node_modules/bcrypt");
const jwt = require("../../backend/node_modules/jsonwebtoken");

test("live API rejects missing, invalid, expired and unauthorized credentials", async ({
  request,
}) => {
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
  const adminEmail = `e2e-admin-security-${suffix}@example.test`;
  const firstEmail = `e2e-first-${suffix}@example.test`;
  const secondEmail = `e2e-second-${suffix}@example.test`;
  const eventCode = `E2E-SEC-${suffix}`;
  const password = "E2eSecurityPassword123!";
  let eventId: number | undefined;
  let bookingId: number | undefined;
  let uniqueIdentifiersConfirmed = false;
  const [beforeRows] = await connection.query(
    "SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM events) AS events, (SELECT COUNT(*) FROM bookings) AS bookings",
  );
  try {
    const [preexistingUsers] = await connection.query(
      "SELECT id FROM users WHERE email IN (?, ?, ?)",
      [adminEmail, firstEmail, secondEmail],
    );
    const [preexistingEvents] = await connection.query(
      "SELECT id FROM events WHERE event_code = ?",
      [eventCode],
    );
    if (preexistingUsers.length || preexistingEvents.length)
      throw new Error("Generated fixture identifiers already exist.");
    uniqueIdentifiersConfirmed = true;
    const noToken = await request.get("/api/events");
    expect(noToken.status()).toBe(401);
    const invalid = await request.get("/api/events", {
      headers: { Authorization: "Bearer invalid.token.value" },
    });
    expect(invalid.status()).toBe(401);
    const hash = await bcrypt.hash(password, 12);
    const [adminInsert] = await connection.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
      ["Security Admin", adminEmail, hash, "admin"],
    );
    const expired = jwt.sign(
      { id: adminInsert.insertId, role: "admin" },
      process.env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: -1 },
    );
    expect(
      (
        await request.get("/api/events", {
          headers: { Authorization: `Bearer ${expired}` },
        })
      ).status(),
    ).toBe(401);
    for (const email of [firstEmail, secondEmail]) {
      const response = await request.post("/api/auth/register", {
        data: { name: "Security Customer", email, password },
      });
      expect(response.status()).toBe(201);
      expect((await response.json()).id).toBeGreaterThan(0);
    }
    const login = async (email: string) => {
      const response = await request.post("/api/auth/login", {
        data: { email, password },
      });
      expect(response.status()).toBe(200);
      return (await response.json()).token as string;
    };
    const adminToken = await login(adminEmail);
    const firstToken = await login(firstEmail);
    const secondToken = await login(secondEmail);
    const eventBody = {
      eventCode,
      name: "Security Test Event",
      venue: "Test Hall",
      category: "Testing",
      startsAt: new Date(Date.now() + 86400000 * 30).toISOString(),
      ticketPrice: "10.00",
      availableSeats: 2,
    };
    expect(
      (
        await request.post("/api/events", {
          data: eventBody,
          headers: { Authorization: `Bearer ${firstToken}` },
        })
      ).status(),
    ).toBe(403);
    const createdEvent = await request.post("/api/events", {
      data: eventBody,
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(createdEvent.status()).toBe(201);
    eventId = (await createdEvent.json()).id;
    const booked = await request.post(`/api/events/${eventId}/book`, {
      data: { tickets: 1 },
      headers: { Authorization: `Bearer ${firstToken}` },
    });
    expect(booked.status()).toBe(201);
    bookingId = (await booked.json()).id;
    expect(
      (
        await request.post(`/api/bookings/${bookingId}/cancel`, {
          headers: { Authorization: `Bearer ${secondToken}` },
        })
      ).status(),
    ).toBe(403);
    const [header, payload, signature] = adminToken.split(".");
    const tampered = `${header}.${payload}.${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;
    expect(
      (
        await request.get("/api/events", {
          headers: { Authorization: `Bearer ${tampered}` },
        })
      ).status(),
    ).toBe(401);
  } finally {
    try {
      if (uniqueIdentifiersConfirmed) {
        const [eventRows] = await connection.query(
          "SELECT id FROM events WHERE event_code = ?",
          [eventCode],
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
          "SELECT id FROM users WHERE email IN (?, ?, ?)",
          [adminEmail, firstEmail, secondEmail],
        );
        const userIds: number[] = userRows.map((row: { id: number }) => row.id);
        if (userIds.length)
          await connection.query(
            `DELETE FROM users WHERE id IN (${userIds.map(() => "?").join(",")})`,
            userIds,
          );
        const [afterRows] = await connection.query(
          "SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM events) AS events, (SELECT COUNT(*) FROM bookings) AS bookings",
        );
        expect(afterRows[0]).toEqual(beforeRows[0]);
      }
    } finally {
      await connection.end();
    }
  }
});
