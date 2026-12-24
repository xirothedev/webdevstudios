import { ConflictException } from '@nestjs/common';
import { describe, expect, test } from 'bun:test';

import type { PrismaService } from '@/prisma';

import { availableStock, ProductRepo } from './product.repo';

// Evaluate a v8 where-callback against a stub field proxy to capture the predicate AST.

// ponytail: hand-rolled fakes per repo-seam rule; swap for a builder if this file grows past ~150 lines
describe('ProductRepo.reserve', () => {
  test('a losing concurrent reserve fails via the conditional-update count check', async () => {
    const captured: { table: string; where: unknown }[] = [];
    const prisma = {
      orm: {
        public: {
          ProductSizeStock: {
            where: (where: unknown) => {
              captured.push({ table: 'ProductSizeStock', where: String(where) });
              return { updateAndCount: async () => 0 };
            },
          },
          Product: {
            where: (where: unknown) => {
              captured.push({ table: 'Product', where: String(where) });
              return { updateAndCount: async () => 0 };
            },
          },
        },
      },
    } as unknown as PrismaService;
    const repo = new ProductRepo(prisma);

    await expect(
      repo.reserve(undefined, [{ productId: 'p1', size: 'M', quantity: 2 }]),
    ).rejects.toThrow(ConflictException);

    await expect(
      repo.reserve(undefined, [{ productId: 'p2', size: null, quantity: 3 }]),
    ).rejects.toThrow(ConflictException);
    expect(captured[0].table).toBe('ProductSizeStock');
    expect(captured[0].where).toContain('productId');
    expect(captured[0].where).toContain('size');
    expect(captured[1].table).toBe('Product');
    expect(captured[1].where).toContain('stock.gte');
  });

  test('a winning reserve decrements through the same conditional update', async () => {
    let updates = 0;
    const prisma = {
      orm: {
        public: {
          ProductSizeStock: {
            where: () => ({
              updateAndCount: async () => {
                updates++;
                return 1;
              },
            }),
          },
          Product: {
            where: () => ({
              updateAndCount: async () => {
                updates++;
                return 1;
              },
            }),
          },
        },
      },
    } as unknown as PrismaService;
    const repo = new ProductRepo(prisma);

    await repo.reserve(undefined, [
      { productId: 'p1', size: 'M', quantity: 1 },
      { productId: 'p2', size: null, quantity: 4 },
    ]);

    expect(updates).toBe(2);
  });
});

describe('availableStock', () => {
  const product = {
    hasSizes: true,
    stock: 10,
    sizeStocks: [
      { id: 'ss-1' as never, productId: 'p1' as never, size: 'M' as const, stock: 3 },
      { id: 'ss-2' as never, productId: 'p1' as never, size: 'L' as const, stock: 0 },
    ],
  };

  test('reads per-size stock when the product has sizes', () => {
    expect(availableStock(product, 'M')).toBe(3);
  });

  test('returns null for an unknown size', () => {
    expect(availableStock(product, 'S')).toBe(null);
  });

  test('falls back to total stock without sizes', () => {
    expect(availableStock({ ...product, hasSizes: false }, 'M')).toBe(10);
    expect(availableStock(product, null)).toBe(10);
  });
});
