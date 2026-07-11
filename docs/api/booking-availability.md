# Booking availability contract

Slice 3 begins with public, read-only appointment availability. Booking creation and slot claiming are deliberately not part of this delivery.

## Endpoint

`GET /api/v1/availability/stores/:storeIdOrSlug/slots`

Required query parameters:

- `serviceId` — active service belonging to the salon.
- `barberId` — active barber belonging to the same salon.
- `date` — salon-local date in `YYYY-MM-DD` format.

The response includes UTC `startAt`/`endAt` values, display-ready salon-local times, timezone, service duration and the enforced 180-minute minimum lead time.

Example:

```text
GET /api/v1/availability/stores/the-grooming-lab-bandra/slots?serviceId=<service-id>&barberId=<barber-id>&date=2026-07-08
```

## Current rules

- Slots are generated in the schedule timezone (`Asia/Kolkata` for development seeds).
- The minimum lead time is three hours.
- Requests are accepted for today through 30 calendar days ahead.
- A service must fit fully inside a barber working window.
- Development schedules use 15-minute start intervals, weekdays 09:00–21:00 and weekends 10:00–22:00.
- Empty `slots` is a valid response for a closed or fully elapsed day.
- Availability is a snapshot. Booking creation will perform an atomic slot claim and must not trust this response as a reservation.

Stable errors include `STORE_NOT_FOUND`, `SERVICE_NOT_FOUND`, `BARBER_NOT_FOUND`, `BARBER_SCHEDULE_NOT_FOUND`, `AVAILABILITY_DATE_IN_PAST`, `AVAILABILITY_DATE_TOO_FAR`, and `VALIDATION_ERROR`.

## Manual test

1. Fetch a salon detail and copy one service ID and one barber ID.
2. Open Swagger at `http://localhost:3000/docs`.
3. Run `getStoreAvailability` with a date within the next 30 days.
4. Confirm each UTC interval matches the returned salon-local time and service duration.
5. Use a service or barber from a different salon and expect HTTP 404.
6. Use yesterday or a date over 30 days away and expect HTTP 400.
