# Identity data model

These collection boundaries and indexes are implemented as identity-module
Mongoose schemas. All timestamps are UTC and long-lived user documents carry
`schemaVersion`.

## Collections

### `users`

Core fields: `_id`, normalized `email`, normalized E.164 `phone`, verification
timestamps, `passwordHash`, `displayName`, `status`, `authorizationVersion`,
accepted terms version/time, created/updated timestamps.

Indexes:

- Unique sparse normalized email: login and identity uniqueness.
- Unique sparse normalized phone: login and identity uniqueness.
- Status plus creation time: administrative review queries.

### `user_roles`

Core fields: `_id`, `userId`, `role`, `scope`, optional `storeId`, `status`,
granted/revoked actor and timestamps.

Indexes:

- Unique user + role + scope + store: prevents duplicate assignments.
- User + status: session hydration and authorization.
- Store + role + status: future store membership authorization lookups.

Application validation enforces `storeId` only for store scope. Grant/revoke
increments the user's `authorizationVersion` so existing access tokens can be
invalidated without embedding mutable permissions.

### `refresh_tokens`

Core fields: `_id`, `userId`, `sessionId`, `familyId`, `deviceId`, `tokenHash`,
`expiresAt`, `rotatedAt`, `replacedByTokenId`, `revokedAt`, revocation reason,
last-used IP/user-agent summaries, created timestamp.

Indexes:

- Unique token hash: token lookup.
- User + revoked + expiry: session listing and global logout.
- Family + revoked: reuse detection and family revocation.
- TTL on `expiresAt`: expired-token cleanup.

### `otp_challenges`

Core fields: `_id`, `identityType`, normalized-identity hash, encrypted delivery
destination where required, `channel`, `purpose`, `codeHash`, attempts,
`expiresAt`, `consumedAt`, resend availability, creation metadata.

Indexes:

- Identity hash + purpose + creation time: throttling and active challenge lookup.
- TTL on `expiresAt`: automatic cleanup.

Never persist or log the plaintext OTP.

### `password_reset_authorizations`

Core fields: `_id`, `userId`, verification-token hash, `expiresAt`, `consumedAt`,
created timestamp.

Indexes: unique token hash and TTL expiry. Successful reset revokes all refresh
token families for the user.

### `devices`

Core fields: `_id`, `userId`, installation ID, platform, device name, app
version, notification capability, last-seen timestamp, revoked timestamp.

Indexes: unique user + installation ID; user + revoked + last seen. Push tokens
are added later and must be encrypted or provider-safe.

### `owner_onboarding_requests`

Core fields: `_id`, applicant user ID, legal/contact information, proposed store
name and city, `status`, review actor/notes/timestamps, created/updated timestamps.

Indexes: applicant + active status, status + creation time. Approval creates the
store and scoped owner assignment through an audited application use case; the
request document does not directly mutate roles.
