# Frontend identity handoff

The backend contract is authoritative for identity wire values. Update the
mobile shell before connecting real authentication.

## Role migration

| Existing mobile value | Canonical API value | Mobile route                 |
| --------------------- | ------------------- | ---------------------------- |
| `customer`            | `customer`          | `(customer)`                 |
| `barber`              | `barber`            | `(professional)`             |
| —                     | `salon_staff`       | `(professional)`             |
| `owner`               | `salon_owner`       | `(owner)`                    |
| `admin`               | `platform_admin`    | Future admin surface         |
| —                     | `support_agent`     | Future admin/support surface |

The mobile `UserRole` parser should accept all six values even though platform
admin and support agent do not yet have production mobile routes. Unsupported
roles should show a safe “use the administration app” state instead of mapping
to owner routes.

## Session mapping

- `SessionMetadataDto.user` replaces the development user summary.
- `availableRoles` populates the role switcher.
- `roleAssignments` is informational client context; it does not authorize an
  action locally.
- `availableBranches` populates branch selection.
- `activeRole` and `activeBranch` remain local preferences. Reset either value
  when it is absent from refreshed session metadata.
- Store access and permissions must always be accepted or rejected by the API.
- Store access/refresh tokens only in SecureStore. Never place them in Zustand
  persistence or AsyncStorage.

## Client integration order

1. Replace development role aliases and navigation fallback behavior.
2. Add generated/manual DTOs matching the Swagger schemas.
3. Add SecureStore-backed token persistence and session hydration.
4. Add refresh-token single-flight handling in the API client.
5. Implement registration, OTP, password login/recovery, logout, and owner
   onboarding against the operational endpoints in `identity-contracts.md`.
