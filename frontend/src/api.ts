export type Role = "customer" | "admin";
export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}
export interface EventRecord {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  availableSeats: number;
}
export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: string;
  bookedAt: string;
  status: "confirmed" | "cancelled";
  event: EventRecord;
}
export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  availableSeats: number;
}
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim();
  const base = configuredBase ? configuredBase.replace(/\/+$/, "") : "/api";
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json();
  if (!response.ok)
    throw new ApiError(
      typeof result?.error === "string"
        ? result.error
        : "Request failed. Please try again.",
      response.status,
    );
  return result as T;
}
