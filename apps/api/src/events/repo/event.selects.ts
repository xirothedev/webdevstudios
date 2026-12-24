import type { Models } from '@/prisma/contract.d.js';

export type { EventRow } from '../events.types';

export const EVENT_SELECT = [
  'id',
  'title',
  'description',
  'startDate',
  'endDate',
  'location',
  'eventType',
  'organizer',
  'attendees',
  'surveyLink',
  'createdBy',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_Event)[];
