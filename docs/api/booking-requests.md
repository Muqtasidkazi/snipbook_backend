# Booking request contract

Slice 3 supports customer booking requests that require salon approval before
they become confirmed appointments. Payment collection remains deferred to Slice 4.

## Customer endpoints

### `POST /api/v1/bookings`

Requires Bearer authentication and an `Idempotency-Key` header.

Body:

- `storeIdOrSlug`
- `serviceId`
- `barberId`
- `startsAt`
- `endsAt`
- optional `notes`
- `paymentPreference`: `pay_at_salon`, `deposit`, or `full_payment`

The server revalidates the service, barber, price, duration, lead time and
availability. It then transactionally claims every 15-minute barber interval and
returns a booking in `pending_salon_approval`.

### `GET /api/v1/bookings/me`

Requires Bearer authentication. Returns the authenticated customer's latest
bookings with display snapshots for the salon, service and barber where
available.

### `POST /api/v1/bookings/:bookingId/cancel`

Requires Bearer authentication. Cancels the authenticated customer's own pending
or confirmed booking until 10 minutes before the appointment start time. The
operation releases the claimed barber intervals and marks the refund policy as
`full_refund` until payments are implemented.

Optional body:

```json
{
  "reason": "Cancelled by customer"
}
```

## Salon operation endpoints

### `POST /api/v1/bookings/:bookingId/approve`

Requires Bearer authentication. Moves a pending booking to `confirmed`.

### `POST /api/v1/bookings/:bookingId/reject`

Requires Bearer authentication. Moves a pending booking to `rejected` and
releases the claimed barber intervals so the time can be booked again.

Optional body:

```json
{
  "reason": "Barber is unavailable"
}
```

## Current statuses

- `pending_salon_approval`
- `confirmed`
- `rejected`
- `cancelled`

## Current limitation

The endpoint is intentionally structured for salon approval, but strict
store-scoped owner/barber authorization is deferred until salon ownership and
staff assignments are modelled. Keep this contract stable and tighten the guard
later rather than changing the customer booking list.

Stable errors include `BOOKING_NOT_FOUND`, `BOOKING_STATUS_CONFLICT`,
`BOOKING_CANCELLATION_CONFLICT`, `BOOKING_CANCELLATION_WINDOW_CLOSED`,
`SLOT_UNAVAILABLE`, `IDEMPOTENCY_KEY_INVALID`, `AUTH_SESSION_REVOKED` and
`VALIDATION_ERROR`.
