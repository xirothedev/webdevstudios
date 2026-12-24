import { Injectable, OnModuleDestroy } from '@nestjs/common';

import { db } from './db';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client = db;
  readonly orm = db.orm;
  readonly transaction = db.transaction;

  async onModuleDestroy() {
    await db.close();
  }
}
