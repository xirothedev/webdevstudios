import { EventType } from '@/prisma/enums';
import { Injectable } from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';

import { PrismaService } from '@/prisma';
import { requireRow } from '@/prisma/errors';
import { EVENT_SELECT, type EventRow } from './event.selects';

@Injectable()
export class EventRepo {
  constructor(private readonly prisma: PrismaService) {}

  private get events() {
    return this.prisma.orm.public.Event;
  }

  async create(data: {
    title: string;
    description?: string;
    startDate: Date;
    endDate: Date;
    location?: string;
    type: EventType;
    organizer?: string;
    attendees?: number;
    surveyLink?: string;
    createdBy?: string;
  }): Promise<EventRow> {
    const { type, ...rest } = data;
    return this.events.select(...EVENT_SELECT).create({ ...rest, eventType: type });
  }

  async findById(id: string): Promise<EventRow | null> {
    return this.events
      .where({ id })
      .select(...EVENT_SELECT)
      .first();
  }

  async findAll(filters?: {
    startDate?: Date;
    endDate?: Date;
    types?: EventType[];
  }): Promise<EventRow[]> {
    const types = filters?.types;
    const base =
      filters?.startDate || filters?.endDate
        ? this.events.where((e) =>
            or(
              ...(filters.startDate ? [e.endDate.gte(filters.startDate)] : []),
              ...(filters.endDate ? [e.startDate.lte(filters.endDate)] : []),
            ),
          )
        : this.events;
    return base
      .with((q) => Boolean(filters?.types?.length) && q.where((e) => e.eventType.in(types!)))
      .select(...EVENT_SELECT)
      .orderBy((e) => e.startDate.asc())
      .all();
  }

  async update(
    id: string,
    data: {
      title?: string;
      description?: string;
      startDate?: Date;
      endDate?: Date;
      location?: string;
      type?: EventType;
      organizer?: string;
      attendees?: number;
      surveyLink?: string;
    },
  ): Promise<EventRow> {
    const { type, ...rest } = data;
    return requireRow(
      await this.events
        .where({ id })
        .select(...EVENT_SELECT)
        .updateFirst(type === undefined ? rest : { ...rest, eventType: type }),
    );
  }

  async delete(id: string): Promise<EventRow> {
    return requireRow(
      await this.events
        .where({ id })
        .select(...EVENT_SELECT)
        .deleteFirst(),
    );
  }
}
