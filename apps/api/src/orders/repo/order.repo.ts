import { OrderStatus, PaymentStatus, ProductSize, ProductSlug } from '@/prisma/enums';
import type { TransactionClient } from '@/prisma/types';
import { Injectable } from '@nestjs/common';
import { subMinutes } from 'date-fns';
import { and } from '@prisma/orm-postgres/orm-client';

import { PrismaService } from '@/prisma';
import { requireRow } from '@/prisma/errors';
import { money } from '@/prisma/money';
import {
  ORDER_ITEM_SELECT,
  ORDER_SELECT,
  ORDER_SHIPPING_ADDRESS_SELECT,
  type OrderRow,
} from './order.selects';

export type { OrderRow } from './order.selects';

// Included to-one relations are typed nullable by v8; the FK is NOT NULL in PostgreSQL.
const asRows = (rows: unknown): OrderRow[] => rows as OrderRow[];
const asRow = (row: unknown): OrderRow | null => row as OrderRow | null;

@Injectable()
export class OrderRepo {
  constructor(private readonly prisma: PrismaService) {}

  private orders(tx?: TransactionClient) {
    return (tx ?? this.prisma).orm.public.Order;
  }

  private withRelations(tx?: TransactionClient) {
    return this.orders(tx)
      .select(...ORDER_SELECT)
      .include('shippingAddress', (s) => s.select(...ORDER_SHIPPING_ADDRESS_SELECT))
      .include('items', (i) => i.select(...ORDER_ITEM_SELECT).orderBy((x) => x.id.asc()));
  }

  async findById(id: string, tx?: TransactionClient): Promise<OrderRow | null> {
    return asRow(await this.withRelations(tx).where({ id }).first());
  }

  async findByCode(code: string, tx?: TransactionClient): Promise<OrderRow | null> {
    return asRow(await this.withRelations(tx).where({ code }).first());
  }

  async findByUserId(
    userId: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<{ orders: OrderRow[]; total: number }> {
    const [orders, agg] = await Promise.all([
      this.withRelations()
        .where({ userId })
        .orderBy((o) => o.createdAt.desc())
        .offset((page - 1) * pageSize)
        .limit(pageSize)
        .all(),
      this.orders()
        .where({ userId })
        .aggregate((a) => ({ total: a.count() })),
    ]);
    return { orders: asRows(orders), total: agg.total };
  }

  async findAll(
    page: number = 1,
    pageSize: number = 10,
    status?: OrderStatus,
  ): Promise<OrderRow[]> {
    return asRows(
      await this.withRelations()
        .with((q) => status !== undefined && q.where({ status }))
        .orderBy((o) => o.createdAt.desc())
        .offset((page - 1) * pageSize)
        .limit(pageSize)
        .all(),
    );
  }

  async countAll(status?: OrderStatus): Promise<number> {
    const base = status ? this.orders().where({ status }) : this.orders();
    const agg = await base.aggregate((a) => ({ total: a.count() }));
    return agg.total;
  }

  async findPendingOrdersByUserId(userId: string): Promise<OrderRow[]> {
    return asRows(
      await this.withRelations()
        .where({ userId, status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING })
        .orderBy((o) => o.createdAt.desc())
        .all(),
    );
  }

  async findExpiredPendingOrders(): Promise<OrderRow[]> {
    const fifteenMinutesAgo = subMinutes(new Date(), 15);
    return asRows(
      await this.withRelations()
        .where((o) =>
          and(
            o.status.eq(OrderStatus.PENDING),
            o.paymentStatus.eq(PaymentStatus.PENDING),
            o.createdAt.lt(fifteenMinutesAgo),
          ),
        )
        .all(),
    );
  }

  async generateOrderCode(tx?: TransactionClient): Promise<string> {
    const randomNum = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, '0');
    const code = `#ORD-${randomNum}`;
    const existing = await this.findByCode(code, tx);
    if (existing) return this.generateOrderCode(tx);
    return code;
  }

  async create(
    data: {
      userId: string;
      code: string;
      status: OrderStatus;
      paymentStatus: PaymentStatus;
      totalAmount: number;
      shippingFee: number;
      discountValue: number;
      shippingAddress: {
        fullName: string;
        phone: string;
        addressLine1: string;
        addressLine2?: string | null;
        city: string;
        district: string;
        ward: string;
        postalCode: string;
      };
      items: Array<{
        productId: string | null;
        productSlug: ProductSlug;
        productName: string;
        size: ProductSize | null;
        price: number;
        quantity: number;
      }>;
    },
    tx?: TransactionClient,
  ): Promise<OrderRow> {
    const client = tx ?? this.prisma;
    const shippingAddressRecord = await client.orm.public.ShippingAddress.create({
      fullName: data.shippingAddress.fullName,
      phone: data.shippingAddress.phone,
      addressLine1: data.shippingAddress.addressLine1,
      addressLine2: data.shippingAddress.addressLine2,
      city: data.shippingAddress.city,
      district: data.shippingAddress.district,
      ward: data.shippingAddress.ward,
      postalCode: data.shippingAddress.postalCode,
    });

    return requireRow(
      asRow(
        await this.withRelations(tx).create({
          userId: data.userId,
          code: data.code,
          status: data.status,
          paymentStatus: data.paymentStatus,
          totalAmount: money(data.totalAmount),
          shippingFee: money(data.shippingFee),
          discountValue: money(data.discountValue),
          shippingAddressId: shippingAddressRecord.id,
          items: (i) =>
            i.create(
              data.items.map((item) => ({
                productId: item.productId,
                productSlug: item.productSlug,
                productName: item.productName,
                size: item.size,
                price: money(item.price),
                quantity: item.quantity,
              })),
            ),
        }),
      ),
    );
  }

  async updateStatus(id: string, status: OrderStatus): Promise<OrderRow> {
    return requireRow(asRow(await this.withRelations().where({ id }).updateFirst({ status })));
  }

  async cancelPending(id: string, tx?: TransactionClient): Promise<number> {
    return this.orders(tx)
      .where({ id, status: OrderStatus.PENDING })
      .updateAndCount({ status: OrderStatus.CANCELLED });
  }

  // Conditional settle claim: PENDING-only, writes final status+paymentStatus in one row write
  async claimSettled(id: string, paid: boolean, tx?: TransactionClient): Promise<number> {
    return this.orders(tx)
      .where({ id, status: OrderStatus.PENDING })
      .updateAndCount(
        paid
          ? { status: OrderStatus.CONFIRMED, paymentStatus: PaymentStatus.PAID }
          : { status: OrderStatus.CANCELLED, paymentStatus: PaymentStatus.FAILED },
      );
  }

  async expirePending(id: string, tx?: TransactionClient): Promise<number> {
    return this.orders(tx)
      .where({ id, status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING })
      .updateAndCount({ status: OrderStatus.CANCELLED, paymentStatus: PaymentStatus.FAILED });
  }

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<OrderRow> {
    return requireRow(
      asRow(await this.withRelations().where({ id }).updateFirst({ paymentStatus })),
    );
  }
}
