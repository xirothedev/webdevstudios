import { ProductSize } from '@/prisma/enums';
import type { TransactionClient } from '@/prisma/types';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma';
import type { CartWithItems, CartItemWithProduct } from './cart.selects';

@Injectable()
export class CartRepo {
  constructor(private readonly prisma: PrismaService) {}

  private withItems(tx?: TransactionClient) {
    return (tx ?? this.prisma).orm.public.Cart.include('items', (i) =>
      i.include('product', (p) => p.include('sizeStocks')),
    );
  }

  async findOrCreateCart(userId: string, tx?: TransactionClient): Promise<CartWithItems> {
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
    tx?: TransactionClient,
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

  async updateItemQuantity(cartItemId: string, quantity: number, tx?: TransactionClient) {
    return (tx ?? this.prisma).orm.public.CartItem.where({ id: cartItemId }).updateFirst({
      quantity,
    });
  }

  async removeItem(cartItemId: string, tx?: TransactionClient) {
    return (tx ?? this.prisma).orm.public.CartItem.where({ id: cartItemId }).deleteFirst();
  }

  async clearCart(cartId: string, tx?: TransactionClient) {
    return (tx ?? this.prisma).orm.public.CartItem.where({ cartId }).deleteAll();
  }

  async getCartItemById(cartItemId: string): Promise<CartItemWithProduct | null> {
    return this.prisma.orm.public.CartItem.where({ id: cartItemId })
      .include('product', (p) => p.include('sizeStocks'))
      .first() as Promise<CartItemWithProduct | null>;
  }
}
