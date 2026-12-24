/**
 * Copyright (c) 2026 Xiro The Dev <lethanhtrung.trungle@gmail.com>
 *
 * Source Available License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to:
 * - View and study the Software for educational purposes
 * - Fork this repository on GitHub for personal reference
 * - Share links to this repository
 *
 * THE FOLLOWING ARE PROHIBITED:
 * - Using the Software in production or commercial applications
 * - Copying substantial portions of the Software into other projects
 * - Distributing modified versions of the Software
 * - Removing or altering copyright notices
 *
 * For commercial licensing or usage permissions, contact: lethanhtrung.trungle@gmail.com
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 */

import 'dotenv/config';
import { all } from '@prisma/orm-postgres/orm-client';
import { allBlogPosts } from '../data/blog-posts';
import { db } from '../src/prisma/db';
import {
  OrderStatus,
  PaymentStatus,
  ProductSize,
  ProductSlug,
  UserRole,
} from '../src/prisma/enums';
import { decimal, money } from '../src/prisma/money';

async function main() {
  console.log('Seeding WebDev Studios database with Prisma 8...');

  await db.orm.public.OrderItem.where(all()).deleteAll();
  await db.orm.public.Order.where(all()).deleteAll();
  await db.orm.public.ProductSizeStock.where(all()).deleteAll();
  await db.orm.public.Product.where(all()).deleteAll();

  const products = [
    {
      slug: ProductSlug.AO_THUN,
      name: 'Áo Thun WebDev Studios',
      description: 'Áo thun cotton cao cấp với logo WebDev Studios.',
      priceCurrent: 299000,
      priceOriginal: 399000,
      ratingValue: 4.8,
      ratingCount: 120,
      stock: 145,
      hasSizes: true,
      badge: 'Limited',
    },
    {
      slug: ProductSlug.PAD_CHUOT,
      name: 'Pad Chuột WebDev Studios',
      description: 'Pad chuột cao su chống trượt, in logo sắc nét.',
      priceCurrent: 99000,
      priceOriginal: null,
      ratingValue: 4.7,
      ratingCount: 80,
      stock: 100,
      hasSizes: false,
      badge: null,
    },
    {
      slug: ProductSlug.DAY_DEO,
      name: 'Dây Đeo WebDev Studios',
      description: 'Dây đeo vải dệt, móc kim loại bền chắc.',
      priceCurrent: 55000,
      priceOriginal: null,
      ratingValue: 4.6,
      ratingCount: 60,
      stock: 200,
      hasSizes: false,
      badge: null,
    },
    {
      slug: ProductSlug.MOC_KHOA,
      name: 'Móc Khóa WebDev Studios',
      description: 'Móc khóa acrylic in 2 mặt, kích thước 5cm.',
      priceCurrent: 25000,
      priceOriginal: 35000,
      ratingValue: 4.5,
      ratingCount: 40,
      stock: 500,
      hasSizes: false,
      badge: 'Limited',
    },
  ];

  const created = new Map<ProductSlug, string>();
  for (const p of products) {
    const row = await db.orm.public.Product.create({
      slug: p.slug,
      name: p.name,
      description: p.description,
      priceCurrent: money(p.priceCurrent),
      priceOriginal: p.priceOriginal === null ? null : money(p.priceOriginal),
      priceDiscount: p.priceOriginal === null ? null : money(p.priceOriginal - p.priceCurrent),
      ratingValue: decimal(p.ratingValue),
      ratingCount: p.ratingCount,
      stock: p.stock,
      hasSizes: p.hasSizes,
      badge: p.badge,
      isPublished: true,
    });
    created.set(p.slug, row.id);
  }

  await db.orm.public.ProductSizeStock.createAll([
    { productId: created.get(ProductSlug.AO_THUN)!, size: ProductSize.S, stock: 50 },
    { productId: created.get(ProductSlug.AO_THUN)!, size: ProductSize.M, stock: 45 },
    { productId: created.get(ProductSlug.AO_THUN)!, size: ProductSize.L, stock: 30 },
    { productId: created.get(ProductSlug.AO_THUN)!, size: ProductSize.XL, stock: 20 },
  ]);

  const admin = await db.orm.public.User.create({
    email: 'admin@wds.org',
    password: 'placeholder-hash-replace-in-local-dev',
    fullName: 'WebDev Studios Admin',
    role: UserRole.ADMIN,
    emailVerified: true,
  });

  const address = await db.orm.public.ShippingAddress.create({
    fullName: 'WebDev Studios Admin',
    phone: '0900000000',
    addressLine1: '123 Admin Street',
    city: 'HCMC',
    district: 'District 1',
    ward: 'Ward 1',
    postalCode: '70000',
  });

  const order = await db.orm.public.Order.create({
    code: '#ORD-0001',
    userId: admin.id,
    status: OrderStatus.CONFIRMED,
    paymentStatus: PaymentStatus.PAID,
    totalAmount: money(299000),
    shippingFee: money(0),
    discountValue: money(0),
    shippingAddressId: address.id,
    items: (i) =>
      i.create([
        {
          productId: created.get(ProductSlug.AO_THUN)!,
          productSlug: ProductSlug.AO_THUN,
          productName: 'Áo Thun WebDev Studios',
          size: ProductSize.M,
          price: money(299000),
          quantity: 1,
        },
      ]),
  });

  const contentDir = './blog-posts';
  await db.orm.public.BlogPost.createAll(
    allBlogPosts.map((post) => ({
      slug: post.slug,
      title: post.title,
      contentKey: `${contentDir}/${post.slug}.md`,
      contentSize: Buffer.byteLength(post.content, 'utf8'),
      excerpt: post.excerpt,
      authorId: admin.id,
      isPublished: post.isPublished,
      publishedAt: post.isPublished ? new Date() : null,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
    })),
  );

  console.log(
    `Seed done: ${created.size} products, 1 admin user, order ${order.code}, ${allBlogPosts.length} blog posts.`,
  );
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.close();
  });
