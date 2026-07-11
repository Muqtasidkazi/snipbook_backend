import {
  isEmail,
  isPhoneNumber,
  isMongoId,
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';
import { IdentityType, RoleScope } from './identity.enums';

type IdentityLike = { type?: IdentityType };
type RoleAssignmentLike = { scope?: RoleScope };

export function IsIdentityValue(options?: ValidationOptions) {
  return (target: object, propertyName: string): void => {
    registerDecorator({
      name: 'isIdentityValue',
      target: target.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown, arguments_: ValidationArguments): boolean {
          if (typeof value !== 'string') return false;
          const identity = arguments_.object as IdentityLike;

          if (identity.type === IdentityType.Email) return isEmail(value);
          if (identity.type === IdentityType.Phone) return isPhoneNumber(value);
          return false;
        },
      },
    });
  };
}

export function IsStoreScopeId(options?: ValidationOptions) {
  return (target: object, propertyName: string): void => {
    registerDecorator({
      name: 'isStoreScopeId',
      target: target.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown, arguments_: ValidationArguments): boolean {
          const assignment = arguments_.object as RoleAssignmentLike;

          if (assignment.scope === RoleScope.Store) {
            return typeof value === 'string' && isMongoId(value);
          }

          return value === undefined;
        },
      },
    });
  };
}
