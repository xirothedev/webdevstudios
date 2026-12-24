import type { Models } from '@/prisma/contract.d.js';

export type { ReviewWithRelations } from '../review.types';

export const REVIEW_SELECT = [
  'id',
  'rating',
  'comment',
  'userId',
  'productId',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_Review)[];
