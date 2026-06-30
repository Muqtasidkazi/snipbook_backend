# API conventions

- Public REST endpoints use the `/api/v1` prefix.
- Successful responses contain `success`, `data`, optional `meta`, and
  `requestId`.
- Failed responses contain `success: false`, a stable error `code`, a safe
  `message`, optional `details`, and `requestId`.
- Clients may supply `x-request-id` using 1-128 safe characters; otherwise the
  API creates a UUID and returns it in both the header and response envelope.
- Future booking and payment creation endpoints require `Idempotency-Key`.
- Swagger is the living HTTP contract. Every endpoint must document inputs,
  authorization, success, stable failures, examples, and side effects.
