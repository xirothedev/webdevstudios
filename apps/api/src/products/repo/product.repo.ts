import { db as prismaDb } from '@/prisma/db';
type ProductSize = typeof prismaDb.nativeEnums.public.ProductSize.Value;
type ProductSlug = typeof prismaDb.nativeEnums.public.ProductSlug.Value;
import type { Scalars } from '@prisma/orm-postgres/components/runtime';
import type { Contract, Models } from '@/prisma/contract.d.js';
type Product = Scalars<Models.public_Product>;
import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime';
import { ConflictException, Injectable } from '@nestjs/common';
import { and } from '@prisma/orm-postgres/orm-client';

import { PrismaService } from '@/prisma';
import { decimal, money } from '@/prisma/money';
import { PRODUCT_SELECT, type ProductWithRelations } from './product.selects';

export type StockItem = {
  productId: string;
  size: ProductSize | null;
  quantity: number;
};

export function availableStock(
  product: Pick<ProductWithRelations, 'hasSizes' | 'stock' | 'sizeStocks'>,
  size?: ProductSize | null,
): number | null {
  if (!product.hasSizes || !size) {
    return product.stock;
  }
  return product.sizeStocks.find((sizeStock) => sizeStock.size === size)?.stock ?? null;
}

@Injectable()
export class ProductRepo {
  constructor(private readonly prisma: PrismaService) {}

  private get products() {
    return this.prisma.orm.public.Product;
  }

  async reserve(
    tx: PostgresTransactionContext<Contract> | undefined,
    items: StockItem[],
  ): Promise<void> {
    const client = tx ?? this.prisma;

    for (const item of items) {
      if (item.size) {
        const result = await client.orm.public.ProductSizeStock.where((s) =>
          and(s.productId.eq(item.productId), s.size.eq(item.size!), s.stock.gte(item.quantity)),
        ).updateAndCount((s, { fns }) => ({
          stock: fns.raw`${s.stock} - ${item.quantity}`.returns('pg/int4@1'),
        }));
        if (result === 0) {
          throw new ConflictException(
            `Insufficient stock for product ${item.productId} (${item.size})`,
          );
        }
      } else {
        const result = await client.orm.public.Product.where((p) =>
          and(p.id.eq(item.productId), p.stock.gte(item.quantity)),
        ).updateAndCount((p, { fns }) => ({
          stock: fns.raw`${p.stock} - ${item.quantity}`.returns('pg/int4@1'),
        }));
        if (result === 0) {
          throw new ConflictException(`Insufficient stock for product ${item.productId}`);
        }
      }
    }
  }

  async release(
    tx: PostgresTransactionContext<Contract> | undefined,
    items: StockItem[],
  ): Promise<void> {
    const client = tx ?? this.prisma;

    for (const item of items) {
      if (item.size) {
        await client.orm.public.ProductSizeStock.where((s) =>
          and(s.productId.eq(item.productId), s.size.eq(item.size!)),
        ).updateAll((s, { fns }) => ({
          stock: fns.raw`${s.stock} + ${item.quantity}`.returns('pg/int4@1'),
        }));
      } else {
        await client.orm.public.Product.where({ id: item.productId }).updateAll((p, { fns }) => ({
          stock: fns.raw`${p.stock} + ${item.quantity}`.returns('pg/int4@1'),
        }));
      }
    }
  }

  private withRelations() {
    return this.products
      .select(...PRODUCT_SELECT)
      .include('sizeStocks', (s) => s.orderBy((x) => x.size.asc()));
  }

  async findBySlug(slug: ProductSlug): Promise<ProductWithRelations | null> {
    return this.withRelations().where({ slug }).first();
  }

  async findAll(): Promise<ProductWithRelations[]> {
    return this.withRelations()
      .where({ isPublished: true })
      .orderBy((p) => p.createdAt.desc())
      .all();
  }

  async findById(id: string): Promise<ProductWithRelations | null> {
    return this.withRelations().where({ id }).first();
  }

  async updateStock(
    productId: string,
    stock: number,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<Product | null> {
    return (tx ?? this.prisma).orm.public.Product.where({ id: productId }).updateFirst({ stock });
  }

  async updateSizeStock(
    productId: string,
    size: ProductSize,
    stock: number,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<void> {
    await (tx ?? this.prisma).orm.public.ProductSizeStock.upsert({
      create: { productId, size, stock },
      update: { stock },
      conflictOn: ['productId', 'size'],
    });
  }

  async deleteSizeStock(
    productId: string,
    size: ProductSize,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<void> {
    await (tx ?? this.prisma).orm.public.ProductSizeStock.where({ productId, size }).deleteFirst();
  }

  async updateRating(
    productId: string,
    ratingValue: number,
    ratingCount: number,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<Product | null> {
    return (tx ?? this.prisma).orm.public.Product.where({ id: productId }).updateFirst({
      ratingValue: decimal(ratingValue),
      ratingCount,
    });
  }

  async update(
    productId: string,
    data: {
      name?: string;
      description?: string;
      priceCurrent?: number;
      priceOriginal?: number | null;
      badge?: string | null;
      isPublished?: boolean;
    },
  ): Promise<Product | null> {
    const updateData: Partial<{
      name: string;
      description: string;
      priceCurrent: string;
      priceOriginal: string | null;
      priceDiscount: string | null;
      badge: string | null;
      isPublished: boolean;
    }> = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.priceCurrent !== undefined) updateData.priceCurrent = money(data.priceCurrent);
    if (data.priceOriginal !== undefined) {
      updateData.priceOriginal = data.priceOriginal === null ? null : money(data.priceOriginal);
    }
    if (data.badge !== undefined) updateData.badge = data.badge;
    if (data.isPublished !== undefined) updateData.isPublished = data.isPublished;

    const currentPrice = data.priceCurrent;
    const originalPrice = data.priceOriginal;
    if (
      currentPrice !== undefined &&
      originalPrice !== undefined &&
      originalPrice !== null &&
      originalPrice > currentPrice
    ) {
      updateData.priceDiscount = money(originalPrice - currentPrice);
    } else if (originalPrice === null) {
      updateData.priceDiscount = null;
    }

    const required1 = await this.products.where({ id: productId }).updateFirst(updateData);
    if (required1 === null) throw new Error('Record not found');
    return required1;
  }
}
