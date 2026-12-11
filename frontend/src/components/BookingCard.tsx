import { BookingRecord } from "../api";
import { future, when } from "../date";
import { formatMoney } from "../money";

interface Props {
  booking: BookingRecord;
  busy: boolean;
  confirming: boolean;
  onStartCancel: () => void;
  onKeep: () => void;
  onConfirmCancel: () => void;
}

export function BookingCard({
  booking,
  busy,
  confirming,
  onStartCancel,
  onKeep,
  onConfirmCancel,
}: Props) {
  return (
    <article className="booking-card">
      <div>
        <span className={`status ${booking.status}`}>{booking.status}</span>
        <h2>{booking.event.name}</h2>
        <p>
          {booking.event.venue} · {when(booking.event.startsAt)}
        </p>
        <p>
          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ·
          Booked {when(booking.bookedAt)}
        </p>
      </div>
      <div className="booking-total">
        <small>Total paid</small>
        <strong>{formatMoney(booking.totalPrice)}</strong>
        {booking.status === "confirmed" &&
          future(booking.event.startsAt) &&
          (confirming ? (
            <div className="cancel-confirm">
              <p>
                Cancel this booking and restore {booking.tickets}{" "}
                {booking.tickets === 1 ? "seat" : "seats"}?
              </p>
              <button className="secondary" disabled={busy} onClick={onKeep}>
                Keep booking
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={onConfirmCancel}
              >
                Confirm cancellation
              </button>
            </div>
          ) : (
            <button
              className="secondary"
              disabled={busy}
              onClick={onStartCancel}
            >
              Cancel booking
            </button>
          ))}
      </div>
    </article>
  );
}
