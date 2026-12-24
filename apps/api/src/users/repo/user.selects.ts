import type { Models } from '@/prisma/contract.d.js';

export const USER_SELECT = [
  'id',
  'email',
  'fullName',
  'phone',
  'avatar',
  'role',
  'mfaEnabled',
  'emailVerified',
  'phoneVerified',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_User)[];

// ponytail: second select instead of leaking password/mfaSecret through the safe one
export const USER_AUTH_SELECT = [
  ...USER_SELECT,
  'password',
  'mfaSecret',
] as const satisfies readonly (keyof Models.public_User)[];

export type UserRow = Pick<Models.public_User, (typeof USER_SELECT)[number]>;
export type UserAuthRow = Pick<Models.public_User, (typeof USER_AUTH_SELECT)[number]>;
