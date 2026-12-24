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
