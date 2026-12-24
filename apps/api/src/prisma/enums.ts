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

import { db } from './db';

export const DeviceType = db.nativeEnums.public.DeviceType.members;
export type DeviceType = (typeof db.nativeEnums.public.DeviceType.names)[number];

export const DiscountType = db.nativeEnums.public.DiscountType.members;
export type DiscountType = (typeof db.nativeEnums.public.DiscountType.names)[number];

export const EventType = db.nativeEnums.public.EventType.members;
export type EventType = (typeof db.nativeEnums.public.EventType.names)[number];

export const MFAMethod = db.nativeEnums.public.MFAMethod.members;
export type MFAMethod = (typeof db.nativeEnums.public.MFAMethod.names)[number];

export const OAuthProvider = db.nativeEnums.public.OAuthProvider.members;
export type OAuthProvider = (typeof db.nativeEnums.public.OAuthProvider.names)[number];

export const OrderStatus = db.nativeEnums.public.OrderStatus.members;
export type OrderStatus = (typeof db.nativeEnums.public.OrderStatus.names)[number];

export const PaymentStatus = db.nativeEnums.public.PaymentStatus.members;
export type PaymentStatus = (typeof db.nativeEnums.public.PaymentStatus.names)[number];

export const PaymentTransactionStatus = db.nativeEnums.public.PaymentTransactionStatus.members;
export type PaymentTransactionStatus =
  (typeof db.nativeEnums.public.PaymentTransactionStatus.names)[number];

export const ProductSize = db.nativeEnums.public.ProductSize.members;
export type ProductSize = (typeof db.nativeEnums.public.ProductSize.names)[number];

export const ProductSlug = db.nativeEnums.public.ProductSlug.members;
export type ProductSlug = (typeof db.nativeEnums.public.ProductSlug.names)[number];

export const SessionStatus = db.nativeEnums.public.SessionStatus.members;
export type SessionStatus = (typeof db.nativeEnums.public.SessionStatus.names)[number];

export const UserRole = db.nativeEnums.public.UserRole.members;
export type UserRole = (typeof db.nativeEnums.public.UserRole.names)[number];
