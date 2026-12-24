import type { Models } from '@/prisma/contract.d.js';

export const PAYMENT_TRANSACTION_SELECT = [
  'id',
  'orderId',
  'transactionCode',
  'amount',
  'status',
  'paymentUrl',
  'payosData',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_PaymentTransaction)[];

export type PaymentTransactionRow = Pick<
  Models.public_PaymentTransaction,
  (typeof PAYMENT_TRANSACTION_SELECT)[number]
>;
