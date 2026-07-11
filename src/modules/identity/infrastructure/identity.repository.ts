import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Types } from 'mongoose';
import {
  IdentityType,
  OwnerOnboardingStatus,
  RoleScope,
  UserRole,
  UserStatus,
  type IdentityDto,
  type OwnerOnboardingRequestDto,
} from '../contracts';
import {
  DeviceRecord,
  OtpChallengeRecord,
  type OtpChallengeDocument,
  OwnerOnboardingRecord,
  type OwnerOnboardingDocument,
  RefreshTokenRecord,
  type RefreshTokenDocument,
  UserRecord,
  type UserDocument,
  UserRoleRecord,
} from './identity.schemas';

@Injectable()
export class IdentityRepository {
  constructor(
    @InjectModel(UserRecord.name) private readonly users: Model<UserRecord>,
    @InjectModel(UserRoleRecord.name)
    private readonly userRoles: Model<UserRoleRecord>,
    @InjectModel(OtpChallengeRecord.name)
    private readonly otpChallenges: Model<OtpChallengeRecord>,
    @InjectModel(RefreshTokenRecord.name)
    private readonly refreshTokens: Model<RefreshTokenRecord>,
    @InjectModel(DeviceRecord.name)
    private readonly devices: Model<DeviceRecord>,
    @InjectModel(OwnerOnboardingRecord.name)
    private readonly ownerRequests: Model<OwnerOnboardingRecord>,
  ) {}

  async createCustomer(input: {
    displayName: string;
    phone: string;
    email?: string;
    passwordHash: string;
    acceptedTermsVersion: string;
  }): Promise<UserDocument> {
    const user = await this.users.create({
      ...input,
      status: UserStatus.PendingVerification,
      acceptedTermsAt: new Date(),
    });

    try {
      await this.userRoles.create({
        userId: user._id,
        role: UserRole.Customer,
        scope: RoleScope.Platform,
      });
      return user;
    } catch (error) {
      await this.users.deleteOne({ _id: user._id });
      throw error;
    }
  }

  findUserByIdentity(
    identity: IdentityDto,
    includePassword = false,
  ): Promise<UserDocument | null> {
    const query = this.users.findOne(
      identity.type === IdentityType.Email
        ? { email: identity.value }
        : { phone: identity.value },
    );
    if (includePassword) query.select('+passwordHash');
    return query.exec();
  }

  findUserById(userId: string): Promise<UserDocument | null> {
    return this.users.findById(userId).exec();
  }

  async activateUser(
    userId: Types.ObjectId,
    identityType: string,
  ): Promise<void> {
    await this.users.updateOne(
      { _id: userId },
      {
        $set: {
          status: UserStatus.Active,
          ...(identityType === 'phone'
            ? { phoneVerifiedAt: new Date() }
            : { emailVerifiedAt: new Date() }),
        },
      },
    );
  }

  async updatePassword(
    userId: Types.ObjectId,
    passwordHash: string,
  ): Promise<void> {
    await this.users.updateOne(
      { _id: userId },
      { $set: { passwordHash }, $inc: { authorizationVersion: 1 } },
    );
  }

  async rolesForUser(userId: Types.ObjectId): Promise<UserRoleRecord[]> {
    return this.userRoles.find({ userId, status: 'active' }).lean().exec();
  }

  createOtp(input: Omit<OtpChallengeRecord, 'attempts'>) {
    return this.otpChallenges.create(input);
  }

  findOtp(id: string): Promise<OtpChallengeDocument | null> {
    return Types.ObjectId.isValid(id)
      ? this.otpChallenges.findById(id).exec()
      : Promise.resolve(null);
  }

  async recordOtpFailure(id: Types.ObjectId): Promise<void> {
    await this.otpChallenges.updateOne({ _id: id }, { $inc: { attempts: 1 } });
  }

  async consumeOtp(id: Types.ObjectId): Promise<boolean> {
    const result = await this.otpChallenges.updateOne(
      { _id: id, consumedAt: { $exists: false } },
      { $set: { consumedAt: new Date() } },
    );
    return result.modifiedCount === 1;
  }

  async consumeOtpAuthorization(id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) return false;
    const result = await this.otpChallenges.updateOne(
      {
        _id: new Types.ObjectId(id),
        consumedAt: { $exists: true },
        exchangedAt: { $exists: false },
      },
      { $set: { exchangedAt: new Date() } },
    );
    return result.modifiedCount === 1;
  }

  createRefreshToken(input: RefreshTokenRecord): Promise<RefreshTokenDocument> {
    return this.refreshTokens.create(input);
  }

  findRefreshToken(tokenHash: string): Promise<RefreshTokenDocument | null> {
    return this.refreshTokens.findOne({ tokenHash }).exec();
  }

  async rotateRefreshToken(
    current: RefreshTokenDocument,
    replacement: RefreshTokenDocument,
  ): Promise<boolean> {
    const result = await this.refreshTokens.updateOne(
      {
        _id: current._id,
        rotatedAt: { $exists: false },
        revokedAt: { $exists: false },
      },
      { $set: { rotatedAt: new Date(), replacedByTokenId: replacement._id } },
    );
    return result.modifiedCount === 1;
  }

  async revokeFamily(familyId: string, reason: string): Promise<void> {
    await this.refreshTokens.updateMany(
      { familyId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date(), revocationReason: reason } },
    );
  }

  async revokeUserSessions(
    userId: Types.ObjectId,
    reason: string,
  ): Promise<void> {
    await this.refreshTokens.updateMany(
      { userId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date(), revocationReason: reason } },
    );
  }

  hasActiveSession(userId: string, sessionId: string): Promise<boolean> {
    return this.refreshTokens
      .exists({
        userId: new Types.ObjectId(userId),
        sessionId,
        revokedAt: { $exists: false },
        expiresAt: { $gt: new Date() },
      })
      .then(Boolean);
  }

  async registerDevice(
    userId: Types.ObjectId,
    installationId: string,
  ): Promise<void> {
    await this.devices.updateOne(
      { userId, installationId },
      {
        $set: { lastSeenAt: new Date(), revokedAt: undefined },
        $setOnInsert: { platform: 'web' },
      },
      { upsert: true },
    );
  }

  async createOwnerRequest(
    applicantUserId: Types.ObjectId,
    input: OwnerOnboardingRequestDto,
  ): Promise<OwnerOnboardingDocument> {
    const existing = await this.ownerRequests.exists({
      applicantUserId,
      status: OwnerOnboardingStatus.Pending,
    });
    if (existing) throw new Error('OWNER_ONBOARDING_ALREADY_EXISTS');
    return this.ownerRequests.create({ applicantUserId, ...input });
  }
}
