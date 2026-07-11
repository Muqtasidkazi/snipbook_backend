import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import {
  IdentityPermission,
  IdentityType,
  OtpChannel,
  OtpPurpose,
  OwnerOnboardingStatus,
  RoleScope,
  UserRole,
  UserStatus,
} from '../contracts';

@Schema({ collection: 'users', timestamps: true, versionKey: false })
export class UserRecord {
  @Prop({ trim: true, lowercase: true }) email?: string;
  @Prop({ trim: true }) phone?: string;
  @Prop() emailVerifiedAt?: Date;
  @Prop() phoneVerifiedAt?: Date;
  @Prop({ required: true, select: false }) passwordHash!: string;
  @Prop({ required: true, trim: true }) displayName!: string;
  @Prop({ type: String, enum: UserStatus, required: true }) status!: UserStatus;
  @Prop({ default: 1 }) authorizationVersion!: number;
  @Prop({ required: true }) acceptedTermsVersion!: string;
  @Prop({ required: true }) acceptedTermsAt!: Date;
  @Prop({ default: 1 }) schemaVersion!: number;
}
export type UserDocument = HydratedDocument<UserRecord>;
export const UserSchema = SchemaFactory.createForClass(UserRecord);
UserSchema.index({ email: 1 }, { unique: true, sparse: true });
UserSchema.index({ phone: 1 }, { unique: true, sparse: true });
UserSchema.index({ status: 1, createdAt: -1 });

@Schema({ collection: 'roles', timestamps: true, versionKey: false })
export class RoleDefinitionRecord {
  @Prop({ type: String, enum: UserRole, required: true, unique: true })
  code!: UserRole;
  @Prop({ required: true }) label!: string;
  @Prop({ type: [String], enum: IdentityPermission, default: [] })
  permissions!: IdentityPermission[];
}
export const RoleDefinitionSchema =
  SchemaFactory.createForClass(RoleDefinitionRecord);

@Schema({ collection: 'permissions', timestamps: true, versionKey: false })
export class PermissionDefinitionRecord {
  @Prop({
    type: String,
    enum: IdentityPermission,
    required: true,
    unique: true,
  })
  code!: IdentityPermission;
  @Prop({ required: true }) description!: string;
}
export const PermissionDefinitionSchema = SchemaFactory.createForClass(
  PermissionDefinitionRecord,
);

@Schema({ collection: 'user_roles', timestamps: true, versionKey: false })
export class UserRoleRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: UserRecord.name })
  userId!: Types.ObjectId;
  @Prop({ type: String, enum: UserRole, required: true }) role!: UserRole;
  @Prop({ type: String, enum: RoleScope, required: true }) scope!: RoleScope;
  @Prop({ type: SchemaTypes.ObjectId }) storeId?: Types.ObjectId;
  @Prop({ type: String, default: 'active', enum: ['active', 'revoked'] })
  status!: 'active' | 'revoked';
  @Prop({ type: SchemaTypes.ObjectId }) grantedBy?: Types.ObjectId;
  @Prop() revokedAt?: Date;
}
export const UserRoleSchema = SchemaFactory.createForClass(UserRoleRecord);
UserRoleSchema.index(
  { userId: 1, role: 1, scope: 1, storeId: 1 },
  { unique: true },
);
UserRoleSchema.index({ userId: 1, status: 1 });
UserRoleSchema.index({ storeId: 1, role: 1, status: 1 });

@Schema({ collection: 'refresh_tokens', timestamps: true, versionKey: false })
export class RefreshTokenRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: UserRecord.name })
  userId!: Types.ObjectId;
  @Prop({ required: true, index: true }) sessionId!: string;
  @Prop({ required: true, index: true }) familyId!: string;
  @Prop({ required: true }) deviceId!: string;
  @Prop({ required: true, unique: true }) tokenHash!: string;
  @Prop({ required: true }) expiresAt!: Date;
  @Prop() rotatedAt?: Date;
  @Prop({ type: SchemaTypes.ObjectId }) replacedByTokenId?: Types.ObjectId;
  @Prop() revokedAt?: Date;
  @Prop() revocationReason?: string;
}
export type RefreshTokenDocument = HydratedDocument<RefreshTokenRecord>;
export const RefreshTokenSchema =
  SchemaFactory.createForClass(RefreshTokenRecord);
RefreshTokenSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });
RefreshTokenSchema.index({ familyId: 1, revokedAt: 1 });
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

@Schema({ collection: 'otp_challenges', timestamps: true, versionKey: false })
export class OtpChallengeRecord {
  @Prop({ type: SchemaTypes.ObjectId, ref: UserRecord.name })
  userId?: Types.ObjectId;
  @Prop({ type: String, enum: IdentityType, required: true })
  identityType!: IdentityType;
  @Prop({ required: true }) identityHash!: string;
  @Prop({ type: String, enum: OtpChannel, required: true })
  channel!: OtpChannel;
  @Prop({ type: String, enum: OtpPurpose, required: true })
  purpose!: OtpPurpose;
  @Prop({ required: true }) codeHash!: string;
  @Prop({ default: 0 }) attempts!: number;
  @Prop({ required: true }) expiresAt!: Date;
  @Prop({ required: true }) resendAvailableAt!: Date;
  @Prop() consumedAt?: Date;
  @Prop() exchangedAt?: Date;
}
export type OtpChallengeDocument = HydratedDocument<OtpChallengeRecord>;
export const OtpChallengeSchema =
  SchemaFactory.createForClass(OtpChallengeRecord);
OtpChallengeSchema.index({ identityHash: 1, purpose: 1, createdAt: -1 });
OtpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

@Schema({
  collection: 'password_reset_authorizations',
  timestamps: true,
  versionKey: false,
})
export class PasswordResetAuthorizationRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: UserRecord.name })
  userId!: Types.ObjectId;
  @Prop({ required: true, unique: true }) tokenHash!: string;
  @Prop({ required: true }) expiresAt!: Date;
  @Prop() consumedAt?: Date;
}
export const PasswordResetAuthorizationSchema = SchemaFactory.createForClass(
  PasswordResetAuthorizationRecord,
);
PasswordResetAuthorizationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 },
);

@Schema({ collection: 'devices', timestamps: true, versionKey: false })
export class DeviceRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: UserRecord.name })
  userId!: Types.ObjectId;
  @Prop({ required: true }) installationId!: string;
  @Prop({ type: String, enum: ['ios', 'android', 'web'], default: 'web' })
  platform!: 'ios' | 'android' | 'web';
  @Prop() deviceName?: string;
  @Prop() appVersion?: string;
  @Prop() lastSeenAt?: Date;
  @Prop() revokedAt?: Date;
}
export const DeviceSchema = SchemaFactory.createForClass(DeviceRecord);
DeviceSchema.index({ userId: 1, installationId: 1 }, { unique: true });
DeviceSchema.index({ userId: 1, revokedAt: 1, lastSeenAt: -1 });

@Schema({
  collection: 'owner_onboarding_requests',
  timestamps: true,
  versionKey: false,
})
export class OwnerOnboardingRecord {
  createdAt!: Date;
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: UserRecord.name })
  applicantUserId!: Types.ObjectId;
  @Prop({ required: true }) legalName!: string;
  @Prop({ required: true }) contactName!: string;
  @Prop({ required: true, lowercase: true }) email!: string;
  @Prop({ required: true }) phone!: string;
  @Prop({ required: true }) proposedStoreName!: string;
  @Prop({ required: true }) city!: string;
  @Prop({
    type: String,
    enum: OwnerOnboardingStatus,
    default: OwnerOnboardingStatus.Pending,
  })
  status!: OwnerOnboardingStatus;
  @Prop({ type: SchemaTypes.ObjectId }) reviewedBy?: Types.ObjectId;
  @Prop() reviewNotes?: string;
  @Prop() reviewedAt?: Date;
}
export type OwnerOnboardingDocument = HydratedDocument<OwnerOnboardingRecord>;
export const OwnerOnboardingSchema = SchemaFactory.createForClass(
  OwnerOnboardingRecord,
);
OwnerOnboardingSchema.index({ applicantUserId: 1, status: 1 });
OwnerOnboardingSchema.index({ status: 1, createdAt: 1 });
