import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsMongoId,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUUID,
  Length,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  IdentityType,
  OwnerOnboardingStatus,
  OtpChannel,
  OtpPurpose,
  RoleScope,
  UserRole,
  UserStatus,
} from './identity.enums';
import { IsIdentityValue, IsStoreScopeId } from './identity.validators';

export class IdentityDto {
  @ApiProperty({ enum: IdentityType, example: IdentityType.Phone })
  @IsEnum(IdentityType)
  type!: IdentityType;

  @ApiProperty({
    description: 'Normalized email address or E.164 phone number.',
    example: '+919876543210',
  })
  @IsIdentityValue({
    message: 'value must match the declared email or E.164 phone type',
  })
  value!: string;
}

export class UserSummaryDto {
  @ApiProperty({ example: '665f18c8b9ad92731c05e101' })
  @IsMongoId()
  id!: string;

  @ApiProperty({ example: 'Aarav Sharma' })
  @IsString()
  displayName!: string;

  @ApiProperty({ enum: UserStatus, example: UserStatus.Active })
  @IsEnum(UserStatus)
  status!: UserStatus;

  @ApiPropertyOptional({ example: 'aarav@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsPhoneNumber()
  phone?: string;
}

export class BranchSummaryDto {
  @ApiProperty({ example: '665f18c8b9ad92731c05e102' })
  @IsMongoId()
  id!: string;

  @ApiProperty({ example: 'SnipBook Bandra' })
  @IsString()
  name!: string;
}

export class RoleAssignmentDto {
  @ApiProperty({ enum: UserRole, example: UserRole.SalonOwner })
  @IsEnum(UserRole)
  role!: UserRole;

  @ApiProperty({ enum: RoleScope, example: RoleScope.Store })
  @IsEnum(RoleScope)
  scope!: RoleScope;

  @ApiPropertyOptional({
    example: '665f18c8b9ad92731c05e102',
    description: 'Required when scope is store.',
  })
  @IsStoreScopeId({
    message: 'storeId must be a UUID for store scope and absent otherwise',
  })
  storeId?: string;
}

export class SessionMetadataDto {
  @ApiProperty({ type: UserSummaryDto })
  @ValidateNested()
  @Type(() => UserSummaryDto)
  user!: UserSummaryDto;

  @ApiProperty({ enum: UserRole, isArray: true })
  @IsArray()
  @IsEnum(UserRole, { each: true })
  availableRoles!: UserRole[];

  @ApiProperty({ type: RoleAssignmentDto, isArray: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleAssignmentDto)
  roleAssignments!: RoleAssignmentDto[];

  @ApiProperty({ type: BranchSummaryDto, isArray: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BranchSummaryDto)
  availableBranches!: BranchSummaryDto[];
}

export class TokenPairDto {
  @ApiProperty({ description: 'Short-lived bearer token.' })
  @IsString()
  accessToken!: string;

  @ApiProperty({ description: 'Rotating opaque refresh token.' })
  @IsString()
  refreshToken!: string;

  @ApiProperty({ format: 'date-time' })
  @IsString()
  accessTokenExpiresAt!: string;

  @ApiProperty({ format: 'date-time' })
  @IsString()
  refreshTokenExpiresAt!: string;
}

export class AuthSessionDto extends SessionMetadataDto {
  @ApiProperty({ type: TokenPairDto })
  @ValidateNested()
  @Type(() => TokenPairDto)
  tokens!: TokenPairDto;
}

export class CustomerRegistrationRequestDto {
  @ApiProperty({ example: 'Aarav Sharma' })
  @IsString()
  @Length(2, 100)
  displayName!: string;

  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber()
  phone!: string;

  @ApiPropertyOptional({ example: 'aarav@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ minLength: 10, writeOnly: true })
  @IsString()
  @MinLength(10)
  password!: string;

  @ApiProperty({ example: '2026-06-01' })
  @IsString()
  acceptedTermsVersion!: string;
}

export class LoginRequestDto {
  @ApiProperty({ type: IdentityDto })
  @ValidateNested()
  @Type(() => IdentityDto)
  identity!: IdentityDto;

  @ApiProperty({ minLength: 10, writeOnly: true })
  @IsString()
  @MinLength(10)
  password!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  deviceId!: string;
}

export class RequestOtpDto {
  @ApiProperty({ type: IdentityDto })
  @ValidateNested()
  @Type(() => IdentityDto)
  identity!: IdentityDto;

  @ApiProperty({ enum: OtpChannel, example: OtpChannel.Sms })
  @IsEnum(OtpChannel)
  channel!: OtpChannel;

  @ApiProperty({ enum: OtpPurpose, example: OtpPurpose.Registration })
  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;
}

export class OtpChallengeDto {
  @ApiProperty({ example: '665f18c8b9ad92731c05e104' })
  @IsMongoId()
  challengeId!: string;

  @ApiProperty({ format: 'date-time' })
  @IsString()
  expiresAt!: string;

  @ApiProperty({ format: 'date-time' })
  @IsString()
  resendAvailableAt!: string;
}

export class VerifyOtpRequestDto {
  @ApiProperty({ example: '665f18c8b9ad92731c05e104' })
  @IsMongoId()
  challengeId!: string;

  @ApiProperty({
    example: '123456',
    minLength: 6,
    maxLength: 6,
    writeOnly: true,
  })
  @IsString()
  @Length(6, 6)
  code!: string;
}

export class OtpVerificationDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  verified!: true;

  @ApiProperty({ enum: OtpPurpose })
  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;

  @ApiProperty({
    description: 'Short-lived, single-use authorization for the OTP purpose.',
    writeOnly: true,
  })
  @IsString()
  verificationToken!: string;

  @ApiProperty({ format: 'date-time' })
  @IsString()
  expiresAt!: string;
}

export class OtpSessionRequestDto {
  @ApiProperty({ writeOnly: true })
  @IsString()
  verificationToken!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  deviceId!: string;
}

export class RefreshSessionRequestDto {
  @ApiProperty({ writeOnly: true })
  @IsString()
  refreshToken!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  deviceId!: string;
}

export class LogoutRequestDto {
  @ApiProperty({ writeOnly: true })
  @IsString()
  refreshToken!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allSessions?: boolean;
}

export class ForgotPasswordRequestDto {
  @ApiProperty({ type: IdentityDto })
  @ValidateNested()
  @Type(() => IdentityDto)
  identity!: IdentityDto;
}

export class ResetPasswordRequestDto {
  @ApiProperty({ writeOnly: true })
  @IsString()
  resetToken!: string;

  @ApiProperty({ minLength: 10, writeOnly: true })
  @IsString()
  @MinLength(10)
  newPassword!: string;
}

export class OwnerOnboardingRequestDto {
  @ApiProperty({ example: 'Ritual Grooming Private Limited' })
  @IsString()
  @Length(2, 160)
  legalName!: string;

  @ApiProperty({ example: 'Meera Patel' })
  @IsString()
  @Length(2, 100)
  contactName!: string;

  @ApiProperty({ example: 'meera@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber()
  phone!: string;

  @ApiProperty({ example: 'Ritual Grooming Studio' })
  @IsString()
  @Length(2, 160)
  proposedStoreName!: string;

  @ApiProperty({ example: 'Mumbai' })
  @IsString()
  @Length(2, 100)
  city!: string;
}

export class OwnerOnboardingReceiptDto {
  @ApiProperty({ example: '665f18c8b9ad92731c05e103' })
  @IsMongoId()
  id!: string;

  @ApiProperty({
    enum: OwnerOnboardingStatus,
    example: OwnerOnboardingStatus.Pending,
  })
  @IsEnum(OwnerOnboardingStatus)
  status!: OwnerOnboardingStatus;

  @ApiProperty({ format: 'date-time' })
  @IsString()
  submittedAt!: string;
}
