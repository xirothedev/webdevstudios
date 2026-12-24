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

import type { Scalars } from '@prisma/orm-postgres/components/runtime';
import type { Models } from '@/prisma/contract.d.js';
type Cart = Scalars<Models.public_Cart>;
type CartItem = Scalars<Models.public_CartItem>;
type Product = Scalars<Models.public_Product>;
type ProductSizeStock = Scalars<Models.public_ProductSizeStock>;

export type ProductWithStock = Product & {
  sizeStocks: ProductSizeStock[];
};

export type CartItemWithProduct = CartItem & {
  product: ProductWithStock;
};

export type CartWithItems = Cart & {
  items: CartItemWithProduct[];
};
