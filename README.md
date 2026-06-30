# SnipBook API

NestJS modular-monolith foundation for SnipBook. This milestone includes
configuration, MongoDB connectivity, health checks, versioned response
contracts, Swagger, structured logging, validation, throttling, tests, and CI.
It intentionally contains no authentication or business features yet.

## Local setup

1. Use Node 22.13 or newer within the Node 22 line and enable Corepack.
2. Run `corepack prepare pnpm@10.15.1 --activate`.
3. Copy `.env.example` to `.env` and adjust the MongoDB URI if needed.
4. Start MongoDB with `docker compose up -d mongodb`, or use MongoDB Atlas.
5. Run `pnpm install` and `pnpm start:dev`.

The API uses `/api/v1`. Local Swagger documentation is available at `/docs`,
with its JSON contract at `/docs-json`.

## Verification

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`,
`pnpm test:e2e`, `pnpm build`, `pnpm openapi:generate`, and `pnpm doctor`.

Architecture and API rules live under [`docs`](docs/).
