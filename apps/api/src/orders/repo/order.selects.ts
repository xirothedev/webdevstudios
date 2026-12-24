import type { Models } from '@/prisma/contract.d.js';

export const ORDER_SELECT = [
  'id',
  'code',
  'userId',
  'status',
  'paymentStatus',
  'totalAmount',
  'shippingFee',
  'discountValue',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_Order)[];

export const ORDER_SHIPPING_ADDRESS_SELECT = [
  'fullName',
  'phone',
  'addressLine1',
  'addressLine2',
  'city',
  'district',
  'ward',
  'postalCode',
] as const satisfies readonly (keyof Models.public_ShippingAddress)[];

export const ORDER_ITEM_SELECT = [
  'id',
  'productId',
  'productSlug',
  'productName',
  'size',
  'price',
  'quantity',
] as const satisfies readonly (keyof Models.public_OrderItem)[];

export type OrderRow = Pick<Models.public_Order, (typeof ORDER_SELECT)[number]> & {
  shippingAddress: Pick<
    Models.public_ShippingAddress,
    (typeof ORDER_SHIPPING_ADDRESS_SELECT)[number]
  >;
  items: Array<Pick<Models.public_OrderItem, (typeof ORDER_ITEM_SELECT)[number]>>;
};
