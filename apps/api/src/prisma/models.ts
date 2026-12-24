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
import type { Models } from './contract.d.js';

export type Address = Scalars<Models.public_Address>;
export type BlogComment = Scalars<Models.public_BlogComment>;
export type BlogPost = Scalars<Models.public_BlogPost>;
export type BlogPostToBlogTag = Scalars<Models.public_BlogPostToBlogTag>;
export type BlogTag = Scalars<Models.public_BlogTag>;
export type Cart = Scalars<Models.public_Cart>;
export type CartItem = Scalars<Models.public_CartItem>;
export type Device = Scalars<Models.public_Device>;
export type Event = Scalars<Models.public_Event>;
export type ExternalAccount = Scalars<Models.public_ExternalAccount>;
export type MfaBackupCode = Scalars<Models.public_MfaBackupCode>;
export type MfaMethod = Scalars<Models.public_MfaMethod>;
export type Order = Scalars<Models.public_Order>;
export type OrderItem = Scalars<Models.public_OrderItem>;
export type PaymentTransaction = Scalars<Models.public_PaymentTransaction>;
export type Product = Scalars<Models.public_Product>;
export type ProductSizeStock = Scalars<Models.public_ProductSizeStock>;
export type Review = Scalars<Models.public_Review>;
export type SecurityLog = Scalars<Models.public_SecurityLog>;
export type Session = Scalars<Models.public_Session>;
export type ShippingAddress = Scalars<Models.public_ShippingAddress>;
export type User = Scalars<Models.public_User>;
export type Voucher = Scalars<Models.public_Voucher>;
