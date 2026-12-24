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

import { BigNumber } from '@prisma/orm-postgres/runtime';

export { BigNumber };

/** PostgreSQL money columns read and write a decimal string with two fraction digits. */
export function money(value: number | string | BigNumber): string {
  return (value instanceof BigNumber ? value.toNumber() : Number(value)).toFixed(2);
}

/** PostgreSQL numeric(p,s) columns read and write a BigNumber. */
export function decimal(value: number | string | BigNumber): BigNumber {
  return value instanceof BigNumber ? value : new BigNumber(value);
}
