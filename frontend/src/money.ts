function cents(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
}

function display(value: bigint): string {
  return `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;
}

export function formatMoney(value: string): string {
  return display(cents(value));
}

export function formatBookingTotal(
  ticketPrice: string,
  tickets: number,
): string {
  return display(
    cents(ticketPrice) * BigInt(Number.isSafeInteger(tickets) ? tickets : 0),
  );
}
