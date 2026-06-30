# Backend module boundaries

SnipBook starts as one stateless NestJS modular monolith. Controllers validate
transport input and call application services; business rules do not live in
controllers. Persistence is accessed through module-owned repositories so
Mongoose models never become public contracts.

## Planned domain groups

- **Identity:** auth, users, roles, permissions, customers, salon owners, devices
- **Marketplace:** stores, store members, barbers, services, barber services,
  locations, search
- **Scheduling:** schedules, availability, booking holds, bookings
- **Commerce:** payments, refunds, offers, loyalty
- **Engagement:** reviews, favourites, notifications
- **Support:** support tickets, chat, media
- **Platform:** audit, configuration, health, logging, observability

Feature modules are created only when their vertical slice begins. A module may
consume another module's exported application interface, but it must not import
or query another module's Mongoose model directly.

## Deferred infrastructure

MongoDB is the only required data service for the foundation. Booking holds will
start with TTL records and low-volume scheduled work will start with NestJS
scheduling. Redis, BullMQ, WebSockets, and separate workers are introduced only
when concurrency, throughput, or delivery guarantees justify them; their future
use must remain behind module-owned adapters.
