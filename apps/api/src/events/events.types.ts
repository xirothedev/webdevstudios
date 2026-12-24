import type { Event } from '@/prisma/models';

// ponytail: repo selects every Event column, so the row is just the model
export type EventRow = Event;
