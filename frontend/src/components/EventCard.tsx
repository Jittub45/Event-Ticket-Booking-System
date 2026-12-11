import { EventRecord } from "../api";
import { future, when } from "../date";
import { formatBookingTotal, formatMoney } from "../money";

interface Props {
  event: EventRecord;
  quantity: number;
  busy: boolean;
  onQuantityChange: (quantity: number) => void;
  onBook: () => void;
}

export function EventCard({
  event,
  quantity,
  busy,
  onQuantityChange,
  onBook,
}: Props) {
  const canBook =
    future(event.startsAt) &&
    event.availableSeats > 0 &&
    Number.isSafeInteger(quantity) &&
    quantity >= 1 &&
    quantity <= event.availableSeats;

  return (
    <article className="event-card">
      <div className="event-art">
        <span>{event.category}</span>
        <b aria-hidden="true">✦</b>
      </div>
      <div className="event-body">
        <p className="event-date">{when(event.startsAt)}</p>
        <h2>{event.name}</h2>
        <p>{event.venue}</p>
        <div className="event-meta">
          <div>
            <small>From</small>
            <strong>${formatMoney(event.ticketPrice)}</strong>
          </div>
          <span>{event.availableSeats} seats left</span>
        </div>
        <div className="book-row">
          <label className="field">
            Tickets for {event.name}
            <input
              type="number"
              min="1"
              max={event.availableSeats}
              step="1"
              value={quantity}
              onChange={(input) => onQuantityChange(Number(input.target.value))}
            />
          </label>
          <div>
            <small>
              Total: ${formatBookingTotal(event.ticketPrice, quantity)}
            </small>
            <button
              className="primary"
              disabled={busy || !canBook}
              onClick={onBook}
            >
              Book {event.name}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
