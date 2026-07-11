# Identity permission matrix

Permission codes use `resource:action` and are additive. Domain modules will add
their own permissions when implemented; this baseline covers identity only.

| Permission                  | Customer | Barber | Salon staff | Salon owner | Platform admin | Support agent |
| --------------------------- | :------: | :----: | :---------: | :---------: | :------------: | :-----------: |
| `profile:read_own`          |    ✓     |   ✓    |      ✓      |      ✓      |       ✓        |       ✓       |
| `profile:update_own`        |    ✓     |   ✓    |      ✓      |      ✓      |       ✓        |       ✓       |
| `session:read_own`          |    ✓     |   ✓    |      ✓      |      ✓      |       ✓        |       ✓       |
| `session:revoke_own`        |    ✓     |   ✓    |      ✓      |      ✓      |       ✓        |       ✓       |
| `owner_onboarding:create`   |    ✓     |   ✓    |      ✓      |      —      |       —        |       —       |
| `owner_onboarding:read_own` |    ✓     |   ✓    |      ✓      |      ✓      |       —        |       —       |
| `owner_onboarding:review`   |    —     |   —    |      —      |      —      |       ✓        |       —       |
| `user:read`                 |    —     |   —    |      —      |      —      |       ✓        |       ✓       |
| `user:suspend`              |    —     |   —    |      —      |      —      |       ✓        |       —       |
| `role_assignment:manage`    |    —     |   —    |      —      |      —      |       ✓        |       —       |
| `support:access`            |    —     |   —    |      —      |      —      |       ✓        |       ✓       |
| `platform:access`           |    —     |   —    |      —      |      —      |       ✓        |       —       |

Rules:

- Authentication endpoints are public but throttled; they do not require a
  permission.
- `salon_owner` does not imply unrestricted access to every store. Store scope
  is mandatory and checked against each requested resource.
- `barber` and `salon_staff` receive operational permissions only for explicit
  store assignments in later modules.
- Support agents can inspect the minimum user information required for support;
  they cannot assign roles or suspend accounts.
- Platform-admin operations require audit events and cannot be self-granted.
