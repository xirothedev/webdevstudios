import type { Scalars } from '@prisma/orm-postgres/components/runtime';
import type { Models } from '@/prisma/contract.d.js';
type Event = Scalars<Models.public_Event>;

// ponytail: repo selects every Event column, so the row is just the model
export type EventRow = Event;
