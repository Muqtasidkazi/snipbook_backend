import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { IdentityDto, RoleAssignmentDto } from './identity.dto';
import { IdentityType, RoleScope, UserRole } from './identity.enums';

describe('identity contracts', () => {
  it('publishes the six canonical role wire values', () => {
    expect(Object.values(UserRole)).toEqual([
      'customer',
      'barber',
      'salon_staff',
      'salon_owner',
      'platform_admin',
      'support_agent',
    ]);
  });

  it('validates identifiers against their declared type', async () => {
    const validPhone = plainToInstance(IdentityDto, {
      type: IdentityType.Phone,
      value: '+919876543210',
    });
    const invalidEmail = plainToInstance(IdentityDto, {
      type: IdentityType.Email,
      value: '+919876543210',
    });

    await expect(validate(validPhone)).resolves.toHaveLength(0);
    await expect(validate(invalidEmail)).resolves.toHaveLength(1);
  });

  it('requires store IDs only for store-scoped roles', async () => {
    const storeAssignment = plainToInstance(RoleAssignmentDto, {
      role: UserRole.SalonOwner,
      scope: RoleScope.Store,
      storeId: '665f18c8b9ad92731c05e102',
    });
    const invalidPlatformAssignment = plainToInstance(RoleAssignmentDto, {
      role: UserRole.PlatformAdmin,
      scope: RoleScope.Platform,
      storeId: '665f18c8b9ad92731c05e102',
    });

    await expect(validate(storeAssignment)).resolves.toHaveLength(0);
    await expect(validate(invalidPlatformAssignment)).resolves.toHaveLength(1);
  });
});
