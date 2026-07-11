# Identity API contract baseline

Contract DTOs and the endpoints below are implemented. Local development uses a
mock OTP delivery adapter and the configured non-production fixed OTP; production
must replace that adapter before release.

| Method | Path                              | Request DTO                      | Success data                | Auth |
| ------ | --------------------------------- | -------------------------------- | --------------------------- | ---- |
| POST   | `/api/v1/auth/customers/register` | `CustomerRegistrationRequestDto` | `OtpChallengeDto`           | No   |
| POST   | `/api/v1/auth/otp/request`        | `RequestOtpDto`                  | `OtpChallengeDto`           | No   |
| POST   | `/api/v1/auth/otp/verify`         | `VerifyOtpRequestDto`            | `OtpVerificationDto`        | No   |
| POST   | `/api/v1/auth/sessions/password`  | `LoginRequestDto`                | `AuthSessionDto`            | No   |
| POST   | `/api/v1/auth/sessions/otp`       | `OtpSessionRequestDto`           | `AuthSessionDto`            | No   |
| POST   | `/api/v1/auth/sessions/refresh`   | `RefreshSessionRequestDto`       | `AuthSessionDto`            | No   |
| DELETE | `/api/v1/auth/sessions/current`   | `LogoutRequestDto`               | No content                  | Yes  |
| GET    | `/api/v1/auth/me`                 | —                                | `SessionMetadataDto`        | Yes  |
| POST   | `/api/v1/auth/password/forgot`    | `ForgotPasswordRequestDto`       | `OtpChallengeDto`           | No   |
| POST   | `/api/v1/auth/password/reset`     | `ResetPasswordRequestDto`        | No content                  | No   |
| POST   | `/api/v1/owner-onboarding`        | `OwnerOnboardingRequestDto`      | `OwnerOnboardingReceiptDto` | Yes  |

All data is wrapped in the standard success envelope. Authentication failures
use stable codes from `authErrorCodes`; invalid credentials and unknown
identities deliberately share `AUTH_INVALID_CREDENTIALS` or a generic accepted
recovery response to prevent account enumeration.

## OTP flow

1. Request a challenge for a declared purpose and channel.
2. Verify the six-digit code using the challenge ID.
3. Receive a short-lived, single-use `verificationToken` bound to that purpose.
4. Exchange registration/login tokens at the OTP session endpoint, or submit a
   password-reset token to the reset endpoint.

Development uses a mock delivery adapter that never returns OTP values from the
HTTP API or logs. `OTP_FIXED_CODE` provides an explicit local/test code and is
rejected when `NODE_ENV=production`.
