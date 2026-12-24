import type { Models } from '@/prisma/contract.d.js';

export type { CartWithItems, CartItemWithProduct } from '../cart.types';

export const CART_ITEM_PRODUCT_SELECT = [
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

export const CART_WITH_ITEMS_INCLUDE = ['items'] as const;
export const CART_ITEM_INCLUDE = ['product'] as const;
