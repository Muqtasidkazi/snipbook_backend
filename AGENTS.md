# SnipBook API agent guide

This file applies to the entire `backend_snipbook` repository. Read it before
planning or changing backend code.

## Product context

SnipBook is a premium, multi-store grooming marketplace and appointment
platform for customers, barbers, salon staff, salon owners, and future platform
administrators. The backend is a NestJS modular monolith backed by MongoDB. It
must stay inexpensive for a personal-project launch while preserving clean
module boundaries for later scaling.

The confidential blueprint is planning input only. Do not copy, commit, expose,
or redistribute blueprint PDFs. Do not invent business policies where the
blueprint leaves a product decision open.

## Current state and scope

- The backend foundation, identity/authentication slice, customer discovery
  slice, and Slice 3 read-only availability foundation are implemented.
- Implemented: NestJS bootstrap, validated configuration, Mongoose connection,
  liveness/readiness endpoints, Swagger/OpenAPI, structured logging, request
  IDs, response envelopes, normalized errors, validation, throttling, security
  headers, tests, CI, and optional local MongoDB Compose configuration.
- Identity implemented: six canonical roles, scoped sessions, MongoDB schemas
  and indexes, role/permission seeding, customer registration, password and OTP
  sessions, rotating refresh tokens, logout, current-session hydration, password
  recovery, owner-onboarding requests, access guards, stable errors, and Swagger.
  OTP delivery is a mock/fixed-code development adapter, not a production
  messaging integration.
- Marketplace discovery implemented: public salon listing, city/area/text/rating
  and nearby filtering, salon details, services, barber profiles, geospatial
  indexes, deterministic development seeds, tests, and Swagger contracts.
- Slice 2 discovery includes store-scoped barber-detail lookup and canonical
  category keys consumed by the customer frontend.
- Availability implemented: barber schedule collection and indexes, timezone-aware
  slot generation, service-duration validation, three-hour lead time, 30-day
  horizon, development schedule seeds, tests, and Swagger contract.
- Booking request creation is implemented with authenticated customers, required
  idempotency keys, server-owned price/duration validation, transactional 15-minute
  slot claims, notes/payment preference capture, customer booking lists, and
  pending salon approval status.
- Booking approval/rejection endpoints are implemented. Approval moves pending
  requests to `confirmed`; rejection moves them to `rejected` and releases slot
  claims. Strict store-scoped owner/barber authorization remains deferred until
  salon ownership and staff assignments are modelled.
- Customer cancellation is implemented for own pending/confirmed bookings until
  10 minutes before appointment start. Cancellation releases slot claims and
  records a `full_refund` placeholder policy until payments exist.
- Not implemented: production SMS/email delivery, owner-request review/admin
  APIs, store-scoped salon approval authorization, booking rescheduling, payments, notifications, support,
  media, Redis, BullMQ, WebSockets, or provider integrations.
- Do not silently begin a new delivery phase. Confirm its requirements and
  produce or follow an approved vertical-slice plan first.

## Runtime and commands

- Node: `>=22.13 <23`; project version files currently select `22.23.1`.
- Package manager: pnpm `10.15.1` through Corepack.
- Copy `.env.example` to `.env`; never commit `.env` or credentials.
- Use `pnpm start:dev` for development. MongoDB can run through
  `docker compose up -d mongodb` or MongoDB Atlas.
- The HTTP server binds explicitly to `0.0.0.0` so Expo Go devices on the same
  private LAN can reach port 3000. Windows Firewall must allow inbound TCP 3000
  on the Private profile.
- Before handing off meaningful changes, run:
  - `pnpm format:check`
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test -- --runInBand`
  - `pnpm test:e2e`
  - `pnpm build`
  - `pnpm openapi:generate` when HTTP contracts change
  - `pnpm doctor` when runtime or tooling changes

## Architecture rules

- Keep one stateless NestJS modular monolith until measured needs justify
  extraction.
- Follow: controller -> application service/use case -> domain rule ->
  repository or infrastructure adapter.
- Controllers validate transport concerns and remain thin. Business rules must
  not live in controllers.
- Each domain module owns its Mongoose schemas and repositories. Never query or
  import another module's persistence model directly; consume an exported
  application interface instead.
- Do not create generic dumping-ground modules. Place shared HTTP/platform code
  under `src/common` only when it is genuinely cross-domain.
- Avoid circular module dependencies and `forwardRef` as an architectural fix.
- External payment, messaging, maps, geocoding, media, and notification systems
  must sit behind provider-independent interfaces.
- Keep API instances stateless. Use UTC timestamps and retain the relevant store
  time zone for scheduling behavior.

Planned domain groups are documented in
`docs/architecture/backend-modules.md`. Create a feature module only when its
vertical slice begins; do not generate empty controllers and schemas merely to
mirror the future tree.

Identity decisions live in `docs/architecture/adr/0001-identity-and-rbac-baseline.md`.
Canonical identity contracts live under `src/modules/identity/contracts` and
must remain aligned with `docs/api/frontend-identity-handoff.md`.
Marketplace discovery behavior is documented in
`docs/api/marketplace-discovery.md`.
Booking availability behavior is documented in
`docs/api/booking-availability.md`.
Booking request behavior is documented in `docs/api/booking-requests.md`.

## API and contract rules

- Public REST endpoints use `/api/v1`.
- Success responses use `ApiSuccess<T>`; failures use `ApiFailure` and stable
  `ApiError` codes. Never expose stack traces, database errors, or internal
  exception messages.
- Preserve or generate `x-request-id` and include it in response envelopes.
- Swagger is part of the feature definition of done. Add stable operation IDs,
  authorization requirements, success/error schemas, and realistic examples.
- Regenerate `docs/api/openapi.json` in the same change as any HTTP contract.
- Reserve `Idempotency-Key` for future booking and payment creation. Never trust
  client-side price, availability, discount, tax, payment, or loyalty results.
- Mobile-safe DTOs and enums are contracts; Mongoose documents are not.

## Data, reliability, and security

- MongoDB is currently the only required data service. Use bounded embedded
  data and separate collections for unbounded histories and ledgers.
- Document every index with the query or uniqueness rule it supports. Use TTL
  indexes for temporary records such as OTP challenges and booking holds.
- Booking and payment workflows must be concurrency-safe and idempotent; never
  implement an unprotected read-then-insert availability check.
- Redis, BullMQ, workers, and WebSockets remain deferred. Add them only through
  a documented decision and module-owned adapter when workload or reliability
  requires them.
- Validate all external input. Apply authorization both at API boundaries and
  inside domain actions where ownership/store scope matters.
- Never log passwords, OTPs, access or refresh tokens, payment secrets, raw card
  data, or unnecessary personal information. Keep redaction rules current as
  sensitive fields are added.
- Store secrets only in environment configuration. Commit safe examples, never
  working provider credentials.

## Testing and delivery expectations

- Co-locate unit tests with source files using `*.spec.ts`; keep API/e2e tests
  under `test/`.
- Test domain rules independently from NestJS and MongoDB where practical.
- Add repository integration tests for persistence behavior and API tests for
  validation, envelopes, authorization, and stable errors.
- High-risk future flows require concurrency, idempotency, authorization, and
  failure-recovery tests—not only happy-path controller tests.
- A backend feature is incomplete until its business rules, authorization,
  indexes, Swagger contract, tests, logging/audit behavior, failure modes, and
  relevant documentation are present.
- Preserve unrelated user changes and do not create a commit, remote, or deploy
  unless explicitly requested.

## Keep this guide current

Every agent that changes the backend must review this file before handoff.
Update `AGENTS.md` in the same change whenever any of these facts change:

- current milestone or implemented/deferred feature status;
- runtime, package manager, setup, or verification commands;
- architecture, module ownership, API, data, security, or testing conventions;
- provider/infrastructure decisions or important project constraints.

Keep it concise and factual. Put detailed designs in `docs/` and link them from
here instead of turning this guide into a historical changelog.
