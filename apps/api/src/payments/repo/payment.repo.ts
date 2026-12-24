import { db as prismaDb } from '@/prisma/db';
type OrderStatus = typeof prismaDb.nativeEnums.public.OrderStatus.Value;
type PaymentStatus = typeof prismaDb.nativeEnums.public.PaymentStatus.Value;
type PaymentTransactionStatus = typeof prismaDb.nativeEnums.public.PaymentTransactionStatus.Value;
type ProductSize = typeof prismaDb.nativeEnums.public.ProductSize.Value;
import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime';
import type { Contract } from '@/prisma/contract.d.js';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma';
import { money } from '@/prisma/money';
import { PAYMENT_TRANSACTION_SELECT, type PaymentTransactionRow } from './payment.selects';

export type PaymentTransactionWithOrder = PaymentTransactionRow & {
  order: {
    id: string;
    code: string;
    userId: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    totalAmount: string;
    items: Array<{ productId: string | null; size: ProductSize | null; quantity: number }>;
  } | null;
};

export type TransactionListResult = {
  transactions: Array<{
    id: string;
    orderId: string;
    transactionCode: string;
    amount: string;
    status: PaymentTransactionStatus;
    paymentUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
    order: { id: string; code: string; userId: string; totalAmount: string };
  }>;
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

@Injectable()
export class PaymentRepo {
  constructor(private readonly prisma: PrismaService) {}

  private get transactions() {
    return this.prisma.orm.public.PaymentTransaction;
  }

  async create(data: {
    orderId: string;
    transactionCode: string;
    amount: number;
    status: PaymentTransactionStatus;
    paymentUrl?: string;
    payosData?: unknown;
  }): Promise<PaymentTransactionRow> {
    return this.transactions.select(...PAYMENT_TRANSACTION_SELECT).create({
      orderId: data.orderId,
      transactionCode: data.transactionCode,
      amount: money(data.amount),
      status: data.status,
      paymentUrl: data.paymentUrl,
      payosData: data.payosData as never,
    });
  }

  async findByOrderId(orderId: string): Promise<PaymentTransactionRow | null> {
    return this.transactions
      .where({ orderId })
      .select(...PAYMENT_TRANSACTION_SELECT)
      .first();
  }

  async findByTransactionCode(
    transactionCode: string,
  ): Promise<PaymentTransactionWithOrder | null> {
    return this.transactions
      .where({ transactionCode })
      .select(...PAYMENT_TRANSACTION_SELECT)
      .include('order', (o) =>
        o
          .select('id', 'code', 'userId', 'status', 'paymentStatus', 'totalAmount')
          .include('items', (i) => i.select('productId', 'size', 'quantity')),
      )
      .first();
  }

  async updateStatus(
    id: string,
    status: PaymentTransactionStatus,
    payosData?: unknown,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<PaymentTransactionRow | null> {
    const client = tx ?? this.prisma;
    return client.orm.public.PaymentTransaction.where({ id })
      .select(...PAYMENT_TRANSACTION_SELECT)
      .updateFirst({
        status,
        payosData: (payosData ?? undefined) as never,
      });
  }

  async listTransactions(
    page: number = 1,
    limit: number = 10,
    status?: PaymentTransactionStatus,
  ): Promise<TransactionListResult> {
    const offset = (page - 1) * limit;
    const base = status ? this.transactions.where({ status }) : this.transactions;

    const [transactions, agg] = await Promise.all([
      base
        .select(...PAYMENT_TRANSACTION_SELECT)
        .include('order', (o) => o.select('id', 'code', 'userId', 'totalAmount'))
        .orderBy((t) => t.createdAt.desc())
        .offset(offset)
        .limit(limit)
        .all(),
      base.aggregate((a) => ({ total: a.count() })),
    ]);

    const total = agg.total;
    const totalPages = Math.ceil(total / limit);

    return {
      transactions: transactions.map((transaction) => ({
        id: transaction.id,
        orderId: transaction.orderId,
        transactionCode: transaction.transactionCode,
        amount: transaction.amount,
        status: transaction.status,
        paymentUrl: transaction.paymentUrl,
        createdAt: transaction.createdAt,
        updatedAt: transaction.updatedAt,
        order: transaction.order
          ? {
              id: transaction.order.id,
              code: transaction.order.code,
              userId: transaction.order.userId,
              totalAmount: transaction.order.totalAmount,
            }
          : { id: '', code: '', userId: '', totalAmount: '' },
      })),
      pagination: { page, limit, total, totalPages },
    };
  }
}
