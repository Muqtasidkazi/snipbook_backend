export enum UserRole {
  Customer = 'customer',
  Barber = 'barber',
  SalonStaff = 'salon_staff',
  SalonOwner = 'salon_owner',
  PlatformAdmin = 'platform_admin',
  SupportAgent = 'support_agent',
}

export enum UserStatus {
  PendingVerification = 'pending_verification',
  Active = 'active',
  Suspended = 'suspended',
  Deleted = 'deleted',
}

export enum IdentityType {
  Email = 'email',
  Phone = 'phone',
}

export enum OtpChannel {
  Email = 'email',
  Sms = 'sms',
}

export enum OtpPurpose {
  Registration = 'registration',
  Login = 'login',
  PasswordReset = 'password_reset',
  ChangeIdentity = 'change_identity',
}

export enum RoleScope {
  Platform = 'platform',
  Store = 'store',
}

export enum OwnerOnboardingStatus {
  Pending = 'pending',
  Approved = 'approved',
  Rejected = 'rejected',
}

export enum IdentityPermission {
  ProfileReadOwn = 'profile:read_own',
  ProfileUpdateOwn = 'profile:update_own',
  SessionReadOwn = 'session:read_own',
  SessionRevokeOwn = 'session:revoke_own',
  OwnerOnboardingCreate = 'owner_onboarding:create',
  OwnerOnboardingReadOwn = 'owner_onboarding:read_own',
  OwnerOnboardingReview = 'owner_onboarding:review',
  UserRead = 'user:read',
  UserSuspend = 'user:suspend',
  RoleAssignmentManage = 'role_assignment:manage',
  SupportAccess = 'support:access',
  PlatformAccess = 'platform:access',
}

export const authErrorCodes = [
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_ACCOUNT_NOT_ACTIVE',
  'AUTH_IDENTITY_ALREADY_EXISTS',
  'AUTH_IDENTITY_NOT_VERIFIED',
  'AUTH_OTP_INVALID',
  'AUTH_OTP_EXPIRED',
  'AUTH_OTP_ATTEMPTS_EXCEEDED',
  'AUTH_REFRESH_TOKEN_INVALID',
  'AUTH_REFRESH_TOKEN_REUSED',
  'AUTH_SESSION_REVOKED',
  'AUTH_FORBIDDEN',
  'OWNER_ONBOARDING_ALREADY_EXISTS',
] as const;

export type AuthErrorCode = (typeof authErrorCodes)[number];
