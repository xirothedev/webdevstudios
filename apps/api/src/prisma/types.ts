import type { BigNumber } from '@prisma/orm-postgres/runtime';
import type { db } from './db';
import type { Models } from './contract.d.js';

export type PrismaDb = typeof db;
export type TransactionClient = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Decimal = BigNumber;
export type JsonValue = unknown;

export type { Models };
