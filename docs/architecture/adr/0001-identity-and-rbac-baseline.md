# ADR 0001: Identity and RBAC baseline

- Status: accepted
- Date: 2026-06-30

## Decision

Use one user identity with zero or more scoped role assignments. Canonical API
roles are lowercase, stable wire values:

- `customer`
- `barber`
- `salon_staff`
- `salon_owner`
- `platform_admin`
- `support_agent`

Assignments use either `platform` scope or `store` scope. Store-scoped roles
must carry a `storeId`; platform-scoped roles must not. Store membership remains
owned by the future store-members module, while the identity module owns the
authorization assignment and status.

The API returns all available roles, assignments, and branches. `activeRole` and
`activeBranch` are client preferences and are never authorization evidence.
Protected use cases authorize the authenticated user, required permission, and
requested store scope on every call.

## Authentication decisions

- Customers register with verified E.164 phone, password, display name, terms
  version, and optional email. Both phone/email password login and OTP login are
  supported by the contract.
- Owner access is granted only after an onboarding request is approved. An
  onboarding request never grants `salon_owner` by itself.
- Passwords use Argon2id when implementation begins; hashes are never reversible
  and parameters remain upgradeable.
- Access tokens are signed JWTs with a 15-minute lifetime. Claims contain only
  subject, session ID, issued/expiry times, and authorization version—not full
  profiles or mutable permission lists.
- Refresh tokens are opaque 256-bit values, stored only as hashes, valid for 30
  days, and rotated on every use. Reuse revokes the entire token family.
- OTP codes are six digits, valid for five minutes, single use, hashed at rest,
  limited to five verification attempts, and subject to a 60-second resend
  cooldown plus identifier/IP throttling.
- Password reset and OTP verification return short-lived, single-use purpose
  tokens. Responses remain generic enough to prevent identity enumeration.
- Every refresh token is bound to a registered device record. Logout revokes the
  current token; “all sessions” revokes every active token family for the user.

## Consequences

- A user can be a customer and also work at multiple stores under different
  roles without duplicate accounts.
- Frontends must understand all six roles even when a surface does not provide a
  route for every role.
- Permission checks cannot rely only on route groups or JWT role claims.
- Redis is not required. TTL collections handle temporary OTP/password-reset
  records until measured workload justifies different infrastructure.
