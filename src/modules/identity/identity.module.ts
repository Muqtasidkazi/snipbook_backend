import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { AccessTokenGuard } from './application/access-token.guard';
import { IdentitySeedService } from './application/identity-seed.service';
import { IdentityService } from './application/identity.service';
import {
  MockOtpDeliveryAdapter,
  OTP_DELIVERY_PORT,
} from './application/otp-delivery.port';
import {
  IdentityController,
  OwnerOnboardingController,
} from './identity.controller';
import { IdentityRepository } from './infrastructure/identity.repository';
import {
  DeviceRecord,
  DeviceSchema,
  OtpChallengeRecord,
  OtpChallengeSchema,
  OwnerOnboardingRecord,
  OwnerOnboardingSchema,
  PasswordResetAuthorizationRecord,
  PasswordResetAuthorizationSchema,
  PermissionDefinitionRecord,
  PermissionDefinitionSchema,
  RefreshTokenRecord,
  RefreshTokenSchema,
  RoleDefinitionRecord,
  RoleDefinitionSchema,
  UserRecord,
  UserRoleRecord,
  UserRoleSchema,
  UserSchema,
} from './infrastructure/identity.schemas';

@Module({
  imports: [
    JwtModule.register({}),
    MongooseModule.forFeature([
      { name: UserRecord.name, schema: UserSchema },
      { name: RoleDefinitionRecord.name, schema: RoleDefinitionSchema },
      {
        name: PermissionDefinitionRecord.name,
        schema: PermissionDefinitionSchema,
      },
      { name: UserRoleRecord.name, schema: UserRoleSchema },
      { name: RefreshTokenRecord.name, schema: RefreshTokenSchema },
      { name: OtpChallengeRecord.name, schema: OtpChallengeSchema },
      {
        name: PasswordResetAuthorizationRecord.name,
        schema: PasswordResetAuthorizationSchema,
      },
      { name: DeviceRecord.name, schema: DeviceSchema },
      { name: OwnerOnboardingRecord.name, schema: OwnerOnboardingSchema },
    ]),
  ],
  controllers: [IdentityController, OwnerOnboardingController],
  providers: [
    IdentityRepository,
    IdentityService,
    IdentitySeedService,
    AccessTokenGuard,
    { provide: OTP_DELIVERY_PORT, useClass: MockOtpDeliveryAdapter },
  ],
  exports: [IdentityService, AccessTokenGuard],
})
export class IdentityModule {}
