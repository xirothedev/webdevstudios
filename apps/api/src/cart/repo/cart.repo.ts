import { db as prismaDb } from '@/prisma/db';
type ProductSize = typeof prismaDb.nativeEnums.public.ProductSize.Value;
import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime';
import type { Contract } from '@/prisma/contract.d.js';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma';
import type { CartWithItems, CartItemWithProduct } from './cart.selects';

@Injectable()
export class CartRepo {
  constructor(private readonly prisma: PrismaService) {}

  private withItems(tx?: PostgresTransactionContext<Contract>) {
    return (tx ?? this.prisma).orm.public.Cart.include('items', (i) =>
      i.include('product', (p) => p.include('sizeStocks')),
    );
  }

  async findOrCreateCart(
    userId: string,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<CartWithItems> {
    const existing = await this.withItems(tx).where({ userId }).first();
    if (existing) return existing as CartWithItems;
    return this.withItems(tx).create({ userId }) as Promise<CartWithItems>;
  }

  async findCartItem(cartId: string, productId: string, size: ProductSize | null) {
    return this.prisma.orm.public.CartItem.where({ cartId, productId, size }).first();
  }

  async addItem(
    cartId: string,
    productId: string,
    size: ProductSize | null,
    quantity: number,
    tx?: PostgresTransactionContext<Contract>,
  ) {
    const items = (tx ?? this.prisma).orm.public.CartItem;
    const existingItem = await items.where({ cartId, productId, size }).first();

    if (existingItem) {
      return items.where({ id: existingItem.id }).updateFirst((i, { fns }) => ({
        quantity: fns.raw`${i.quantity} + ${quantity}`.returns('pg/int4@1'),
      }));
    }

    return items.create({ cartId, productId, size, quantity });
  }

  async updateItemQuantity(
    cartItemId: string,
    quantity: number,
    tx?: PostgresTransactionContext<Contract>,
  ) {
    return (tx ?? this.prisma).orm.public.CartItem.where({ id: cartItemId }).updateFirst({
      quantity,
    });
  }

  async removeItem(cartItemId: string, tx?: PostgresTransactionContext<Contract>) {
    return (tx ?? this.prisma).orm.public.CartItem.where({ id: cartItemId }).deleteFirst();
  }

  async clearCart(cartId: string, tx?: PostgresTransactionContext<Contract>) {
    return (tx ?? this.prisma).orm.public.CartItem.where({ cartId }).deleteAll();
  }

  async getCartItemById(cartItemId: string): Promise<CartItemWithProduct | null> {
    return this.prisma.orm.public.CartItem.where({ id: cartItemId })
      .include('product', (p) => p.include('sizeStocks'))
      .first() as Promise<CartItemWithProduct | null>;
  }
}
