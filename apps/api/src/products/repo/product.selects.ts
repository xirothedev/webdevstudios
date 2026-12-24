import type { Models } from '@/prisma/contract.d.js';

export type { ProductWithRelations } from '../product.types';

export const PRODUCT_SELECT = [
  'id',
  'slug',
  'name',
  'description',
  'priceCurrent',
  'priceOriginal',
  'priceDiscount',
  'stock',
  'hasSizes',
  'badge',
  'ratingValue',
  'ratingCount',
  'isPublished',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_Product)[];
