import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  argon2id,
  hash as hashPassword,
  verify as verifyPassword,
} from 'argon2';
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { Types } from 'mongoose';
import { ApiHttpException } from '../../../common/http/api-http.exception';
import type { AppEnvironment } from '../../../config/environment';
import {
  type AuthSessionDto,
  type CustomerRegistrationRequestDto,
  IdentityType,
  type LoginRequestDto,
  type LogoutRequestDto,
  type OtpChallengeDto,
  OtpChannel,
  type OtpSessionRequestDto,
  OtpPurpose,
  type OtpVerificationDto,
  type OwnerOnboardingReceiptDto,
  type OwnerOnboardingRequestDto,
  RoleScope,
  type SessionMetadataDto,
  type RefreshSessionRequestDto,
  type RequestOtpDto,
  type ResetPasswordRequestDto,
  UserStatus,
  type VerifyOtpRequestDto,
} from '../contracts';
import { IdentityRepository } from '../infrastructure/identity.repository';
import type {
  RefreshTokenDocument,
  UserDocument,
} from '../infrastructure/identity.schemas';
import { OTP_DELIVERY_PORT, type OtpDeliveryPort } from './otp-delivery.port';

interface AccessClaims {
  sub: string;
  sid: string;
  av: number;
  type: 'access';
}

interface VerificationClaims {
  sub?: string;
  cid: string;
  purpose: OtpPurpose;
  identityType: IdentityType;
  type: 'verification';
}

@Injectable()
export class IdentityService {
  private readonly dummyPasswordHash = hashPassword(
    'snipbook-invalid-password-placeholder',
    { type: argon2id },
  );

  constructor(
    private readonly repository: IdentityRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppEnvironment, true>,
    @Inject(OTP_DELIVERY_PORT) private readonly otpDelivery: OtpDeliveryPort,
  ) {}

  async registerCustomer(
    input: CustomerRegistrationRequestDto,
  ): Promise<OtpChallengeDto> {
    const phone = input.phone.trim();
    const email = input.email?.trim().toLowerCase();
    const passwordHash = await hashPassword(input.password, { type: argon2id });

    let user: UserDocument;
    try {
      user = await this.repository.createCustomer({
        displayName: input.displayName.trim(),
        phone,
        ...(email ? { email } : {}),
        passwordHash,
        acceptedTermsVersion: input.acceptedTermsVersion,
      });
    } catch (error) {
      if (this.isDuplicateKey(error)) {
        this.fail(
          HttpStatus.CONFLICT,
          'AUTH_IDENTITY_ALREADY_EXISTS',
          'An account already exists for that identity.',
        );
      }
      throw error;
    }

    return this.issueOtp(
      { type: IdentityType.Phone, value: phone },
      OtpChannel.Sms,
      OtpPurpose.Registration,
      user,
    );
  }

  async requestOtp(input: RequestOtpDto): Promise<OtpChallengeDto> {
    const identity = this.normalizeIdentity(input.identity);
    const user = await this.repository.findUserByIdentity(identity);
    return this.issueOtp(
      identity,
      input.channel,
      input.purpose,
      user ?? undefined,
    );
  }

  async verifyOtp(input: VerifyOtpRequestDto): Promise<OtpVerificationDto> {
    const challenge = await this.repository.findOtp(input.challengeId);
    if (
      !challenge ||
      challenge.consumedAt ||
      challenge.expiresAt <= new Date()
    ) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_EXPIRED',
        'The OTP has expired.',
      );
    }
    if (challenge.attempts >= 5) {
      this.fail(
        HttpStatus.TOO_MANY_REQUESTS,
        'AUTH_OTP_ATTEMPTS_EXCEEDED',
        'Too many OTP verification attempts.',
      );
    }

    const suppliedHash = this.hmac(input.code);
    if (!this.safeEqual(suppliedHash, challenge.codeHash)) {
      await this.repository.recordOtpFailure(challenge._id);
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'The OTP is invalid.',
      );
    }
    if (!(await this.repository.consumeOtp(challenge._id))) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'The OTP is invalid.',
      );
    }

    const expiresAt = new Date(Date.now() + 10 * 60_000);
    const verificationToken = await this.jwt.signAsync(
      {
        ...(challenge.userId ? { sub: challenge.userId.toString() } : {}),
        cid: challenge._id.toString(),
        purpose: challenge.purpose,
        identityType: challenge.identityType,
        type: 'verification',
      } satisfies VerificationClaims,
      {
        secret: this.config.get('JWT_VERIFICATION_SECRET', { infer: true }),
        expiresIn: 600,
      },
    );
    return {
      verified: true,
      purpose: challenge.purpose,
      verificationToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async passwordSession(input: LoginRequestDto): Promise<AuthSessionDto> {
    const identity = this.normalizeIdentity(input.identity);
    const user = await this.repository.findUserByIdentity(identity, true);
    const candidateHash = user?.passwordHash ?? (await this.dummyPasswordHash);
    const passwordMatches = await verifyPassword(candidateHash, input.password);
    if (!user || !passwordMatches) {
      this.fail(
        HttpStatus.UNAUTHORIZED,
        'AUTH_INVALID_CREDENTIALS',
        'The credentials are invalid.',
      );
    }
    this.assertActive(user);
    return this.createSession(user, input.deviceId);
  }

  async otpSession(input: OtpSessionRequestDto): Promise<AuthSessionDto> {
    const claims = await this.verifyPurposeToken(input.verificationToken);
    if (
      claims.purpose !== OtpPurpose.Login &&
      claims.purpose !== OtpPurpose.Registration
    ) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'Invalid OTP purpose.',
      );
    }
    if (!claims.sub) {
      this.fail(
        HttpStatus.UNAUTHORIZED,
        'AUTH_INVALID_CREDENTIALS',
        'The credentials are invalid.',
      );
    }
    if (!(await this.repository.consumeOtpAuthorization(claims.cid))) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'OTP authorization has already been used.',
      );
    }
    const user = await this.repository.findUserById(claims.sub);
    if (!user) {
      this.fail(
        HttpStatus.UNAUTHORIZED,
        'AUTH_INVALID_CREDENTIALS',
        'The credentials are invalid.',
      );
    }
    if (
      claims.purpose === OtpPurpose.Registration &&
      user.status === UserStatus.PendingVerification
    ) {
      await this.repository.activateUser(user._id, claims.identityType);
      user.status = UserStatus.Active;
    }
    this.assertActive(user);
    return this.createSession(user, input.deviceId);
  }

  async refreshSession(
    input: RefreshSessionRequestDto,
  ): Promise<AuthSessionDto> {
    const tokenHash = this.sha256(input.refreshToken);
    const current = await this.repository.findRefreshToken(tokenHash);
    if (!current) this.invalidRefresh();
    if (current.rotatedAt) {
      await this.repository.revokeFamily(current.familyId, 'reuse_detected');
      this.fail(
        HttpStatus.UNAUTHORIZED,
        'AUTH_REFRESH_TOKEN_REUSED',
        'The session has been revoked.',
      );
    }
    if (current.revokedAt || current.expiresAt <= new Date())
      this.invalidRefresh();
    if (current.deviceId !== input.deviceId) this.invalidRefresh();

    const user = await this.repository.findUserById(current.userId.toString());
    if (!user) this.invalidRefresh();
    this.assertActive(user);
    return this.createSession(user, input.deviceId, current);
  }

  async logout(userId: string, input: LogoutRequestDto): Promise<void> {
    const current = await this.repository.findRefreshToken(
      this.sha256(input.refreshToken),
    );
    if (!current || current.userId.toString() !== userId) return;
    if (input.allSessions) {
      await this.repository.revokeUserSessions(
        current.userId,
        'user_logout_all',
      );
    } else {
      await this.repository.revokeFamily(current.familyId, 'user_logout');
    }
  }

  async sessionMetadata(userId: string): Promise<SessionMetadataDto> {
    const user = await this.repository.findUserById(userId);
    if (!user) {
      this.fail(
        HttpStatus.UNAUTHORIZED,
        'AUTH_SESSION_REVOKED',
        'Session revoked.',
      );
    }
    return this.toMetadata(user);
  }

  async resetPassword(input: ResetPasswordRequestDto): Promise<void> {
    const claims = await this.verifyPurposeToken(input.resetToken);
    if (claims.purpose !== OtpPurpose.PasswordReset || !claims.sub) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'Invalid reset token.',
      );
    }
    if (!(await this.repository.consumeOtpAuthorization(claims.cid))) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'Reset authorization has already been used.',
      );
    }
    const passwordHash = await hashPassword(input.newPassword, {
      type: argon2id,
    });
    const userId = new Types.ObjectId(claims.sub);
    await this.repository.updatePassword(userId, passwordHash);
    await this.repository.revokeUserSessions(userId, 'password_reset');
  }

  async ownerOnboarding(
    userId: string,
    input: OwnerOnboardingRequestDto,
  ): Promise<OwnerOnboardingReceiptDto> {
    try {
      const request = await this.repository.createOwnerRequest(
        new Types.ObjectId(userId),
        input,
      );
      return {
        id: request._id.toString(),
        status: request.status,
        submittedAt: request.createdAt.toISOString(),
      };
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'OWNER_ONBOARDING_ALREADY_EXISTS'
      ) {
        this.fail(
          HttpStatus.CONFLICT,
          'OWNER_ONBOARDING_ALREADY_EXISTS',
          'An onboarding request is already pending.',
        );
      }
      throw error;
    }
  }

  async validateAccessToken(claims: AccessClaims): Promise<UserDocument> {
    const user = await this.repository.findUserById(claims.sub);
    if (
      !user ||
      user.status !== UserStatus.Active ||
      user.authorizationVersion !== claims.av ||
      !(await this.repository.hasActiveSession(claims.sub, claims.sid))
    ) {
      this.fail(
        HttpStatus.UNAUTHORIZED,
        'AUTH_SESSION_REVOKED',
        'Session revoked.',
      );
    }
    return user;
  }

  private async issueOtp(
    identity: { type: IdentityType; value: string },
    channel: OtpChannel,
    purpose: OtpPurpose,
    user?: UserDocument,
  ): Promise<OtpChallengeDto> {
    if (
      (identity.type === IdentityType.Email && channel !== OtpChannel.Email) ||
      (identity.type === IdentityType.Phone && channel !== OtpChannel.Sms)
    ) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        'The OTP channel does not match the identity type.',
      );
    }
    const fixedCode = this.config.get('OTP_FIXED_CODE', { infer: true });
    const code =
      this.config.get('NODE_ENV', { infer: true }) !== 'production' && fixedCode
        ? fixedCode
        : randomInt(0, 1_000_000).toString().padStart(6, '0');
    const expiresAt = new Date(Date.now() + 5 * 60_000);
    const resendAvailableAt = new Date(Date.now() + 60_000);
    const challenge = await this.repository.createOtp({
      ...(user ? { userId: user._id } : {}),
      identityType: identity.type,
      identityHash: this.sha256(identity.value),
      channel,
      purpose,
      codeHash: this.hmac(code),
      expiresAt,
      resendAvailableAt,
    });
    await this.otpDelivery.send({
      destination: identity.value,
      channel,
      purpose,
      code,
      expiresAt,
    });
    return {
      challengeId: challenge._id.toString(),
      expiresAt: expiresAt.toISOString(),
      resendAvailableAt: resendAvailableAt.toISOString(),
    };
  }

  private async createSession(
    user: UserDocument,
    deviceId: string,
    current?: RefreshTokenDocument,
  ): Promise<AuthSessionDto> {
    const sessionId = current?.sessionId ?? randomUUID();
    const familyId = current?.familyId ?? randomUUID();
    const rawRefreshToken = randomBytes(32).toString('base64url');
    const refreshTokenExpiresAt = new Date(
      Date.now() +
        this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 86_400_000,
    );
    const replacement = await this.repository.createRefreshToken({
      userId: user._id,
      sessionId,
      familyId,
      deviceId,
      tokenHash: this.sha256(rawRefreshToken),
      expiresAt: refreshTokenExpiresAt,
    });
    if (
      current &&
      !(await this.repository.rotateRefreshToken(current, replacement))
    ) {
      await this.repository.revokeFamily(familyId, 'rotation_race');
      this.invalidRefresh();
    }
    await this.repository.registerDevice(user._id, deviceId);

    const accessTtl = this.config.get('ACCESS_TOKEN_TTL_SECONDS', {
      infer: true,
    });
    const accessToken = await this.jwt.signAsync(
      {
        sub: user._id.toString(),
        sid: sessionId,
        av: user.authorizationVersion,
        type: 'access',
      } satisfies AccessClaims,
      {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
        expiresIn: accessTtl,
      },
    );
    return {
      ...(await this.toMetadata(user)),
      tokens: {
        accessToken,
        refreshToken: rawRefreshToken,
        accessTokenExpiresAt: new Date(
          Date.now() + accessTtl * 1000,
        ).toISOString(),
        refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
      },
    };
  }

  private async toMetadata(user: UserDocument): Promise<SessionMetadataDto> {
    const assignments = await this.repository.rolesForUser(user._id);
    return {
      user: {
        id: user._id.toString(),
        displayName: user.displayName,
        status: user.status,
        ...(user.email ? { email: user.email } : {}),
        ...(user.phone ? { phone: user.phone } : {}),
      },
      availableRoles: [
        ...new Set(assignments.map((assignment) => assignment.role)),
      ],
      roleAssignments: assignments.map((assignment) => ({
        role: assignment.role,
        scope: assignment.scope,
        ...(assignment.scope === RoleScope.Store && assignment.storeId
          ? { storeId: assignment.storeId.toString() }
          : {}),
      })),
      availableBranches: [],
    };
  }

  private normalizeIdentity(identity: { type: IdentityType; value: string }) {
    return {
      type: identity.type,
      value:
        identity.type === IdentityType.Email
          ? identity.value.trim().toLowerCase()
          : identity.value.trim(),
    };
  }

  private async verifyPurposeToken(token: string): Promise<VerificationClaims> {
    try {
      const claims = await this.jwt.verifyAsync<VerificationClaims>(token, {
        secret: this.config.get('JWT_VERIFICATION_SECRET', { infer: true }),
      });
      if (claims.type !== 'verification') throw new Error('wrong token type');
      return claims;
    } catch {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'AUTH_OTP_INVALID',
        'Invalid verification token.',
      );
    }
  }

  private assertActive(user: UserDocument): void {
    if (user.status !== UserStatus.Active) {
      this.fail(
        HttpStatus.FORBIDDEN,
        'AUTH_ACCOUNT_NOT_ACTIVE',
        'The account is not active.',
      );
    }
  }

  private invalidRefresh(): never {
    return this.fail(
      HttpStatus.UNAUTHORIZED,
      'AUTH_REFRESH_TOKEN_INVALID',
      'The refresh token is invalid.',
    );
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private hmac(value: string): string {
    return createHmac(
      'sha256',
      this.config.get('OTP_HASH_SECRET', { infer: true }),
    )
      .update(value)
      .digest('hex');
  }

  private safeEqual(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return (
      leftBuffer.length === rightBuffer.length &&
      timingSafeEqual(leftBuffer, rightBuffer)
    );
  }

  private isDuplicateKey(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }

  private fail(status: HttpStatus, code: string, message: string): never {
    throw new ApiHttpException(status, code, message);
  }
}
