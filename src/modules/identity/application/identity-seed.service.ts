import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ConnectionStates, type Connection, type Model } from 'mongoose';
import { IdentityPermission, UserRole } from '../contracts';
import {
  PermissionDefinitionRecord,
  RoleDefinitionRecord,
} from '../infrastructure/identity.schemas';

const allPermissions = Object.values(IdentityPermission);
const basicPermissions = [
  IdentityPermission.ProfileReadOwn,
  IdentityPermission.ProfileUpdateOwn,
  IdentityPermission.SessionReadOwn,
  IdentityPermission.SessionRevokeOwn,
];

const rolePermissions: Record<UserRole, IdentityPermission[]> = {
  [UserRole.Customer]: [
    ...basicPermissions,
    IdentityPermission.OwnerOnboardingCreate,
    IdentityPermission.OwnerOnboardingReadOwn,
  ],
  [UserRole.Barber]: [
    ...basicPermissions,
    IdentityPermission.OwnerOnboardingCreate,
  ],
  [UserRole.SalonStaff]: [
    ...basicPermissions,
    IdentityPermission.OwnerOnboardingCreate,
  ],
  [UserRole.SalonOwner]: [
    ...basicPermissions,
    IdentityPermission.OwnerOnboardingReadOwn,
  ],
  [UserRole.PlatformAdmin]: allPermissions.filter(
    (permission) => permission !== IdentityPermission.OwnerOnboardingCreate,
  ),
  [UserRole.SupportAgent]: [
    ...basicPermissions,
    IdentityPermission.UserRead,
    IdentityPermission.SupportAccess,
  ],
};

@Injectable()
export class IdentitySeedService implements OnModuleInit {
  private readonly logger = new Logger(IdentitySeedService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(RoleDefinitionRecord.name)
    private readonly roles: Model<RoleDefinitionRecord>,
    @InjectModel(PermissionDefinitionRecord.name)
    private readonly permissions: Model<PermissionDefinitionRecord>,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.connection.readyState === ConnectionStates.connected) {
      await this.seed();
      return;
    }
    this.connection.once('connected', () => {
      void this.seed().catch((error: unknown) => {
        this.logger.error('Identity reference-data seeding failed.', error);
      });
    });
  }

  private async seed(): Promise<void> {
    await Promise.all(
      allPermissions.map((code) =>
        this.permissions.updateOne(
          { code },
          { $set: { description: code.replaceAll('_', ' ') } },
          { upsert: true },
        ),
      ),
    );
    await Promise.all(
      Object.values(UserRole).map((code) =>
        this.roles.updateOne(
          { code },
          {
            $set: {
              label: code.replaceAll('_', ' '),
              permissions: rolePermissions[code],
            },
          },
          { upsert: true },
        ),
      ),
    );
  }
}
