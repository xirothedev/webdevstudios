import { db as prismaDb } from '@/prisma/db';
type UserRole = typeof prismaDb.nativeEnums.public.UserRole.Value;
import { Injectable } from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';

import { PrismaService } from '@/prisma';
import { USER_AUTH_SELECT, USER_SELECT, type UserAuthRow, type UserRow } from './user.selects';

export type { UserRow } from './user.selects';

@Injectable()
export class UserRepo {
  constructor(private readonly prisma: PrismaService) {}

  private get users() {
    return this.prisma.orm.public.User;
  }

  async findByEmail(email: string): Promise<UserAuthRow | null> {
    return this.users
      .where({ email })
      .select(...USER_AUTH_SELECT)
      .first();
  }

  async findById(id: string): Promise<UserRow | null> {
    return this.users
      .where({ id })
      .select(...USER_SELECT)
      .first();
  }

  async findByIdWithSecrets(id: string): Promise<UserAuthRow | null> {
    return this.users
      .where({ id })
      .select(...USER_AUTH_SELECT)
      .first();
  }

  async create(data: {
    email: string;
    password?: string;
    fullName?: string;
    phone?: string;
    emailVerified?: boolean;
  }): Promise<UserRow> {
    return this.users.select(...USER_SELECT).create({
      email: data.email,
      password: data.password,
      fullName: data.fullName,
      phone: data.phone,
      emailVerified: data.emailVerified ?? false,
    });
  }

  async update(
    id: string,
    data: Partial<{
      password: string;
      fullName: string;
      phone: string;
      emailVerified: boolean;
      phoneVerified: boolean;
      mfaEnabled: boolean;
      mfaSecret: string;
      avatar: string;
      role: UserRole;
    }>,
  ): Promise<UserRow> {
    const required1 = await this.users
      .where({ id })
      .select(...USER_SELECT)
      .updateFirst(data);
    if (required1 === null) throw new Error('Record not found');
    return required1;
  }

  async searchByKeyword(
    keyword: string,
    page: number,
    limit: number,
    includeEmail: boolean,
  ): Promise<{ users: UserRow[]; total: number }> {
    const pattern = `%${keyword}%`;
    const offset = (page - 1) * limit;
    const base = includeEmail
      ? this.users.where((u) => or(u.email.ilike(pattern), u.fullName.ilike(pattern)))
      : this.users.where((u) => u.fullName.ilike(pattern));
    const [users, agg] = await Promise.all([
      base
        .select(...USER_SELECT)
        .orderBy((u) => u.createdAt.desc())
        .offset(offset)
        .limit(limit)
        .all(),
      base.aggregate((a) => ({ total: a.count() })),
    ]);
    return { users, total: agg.total };
  }

  async list(
    page: number,
    limit: number,
    role?: UserRole,
  ): Promise<{ users: UserRow[]; total: number }> {
    const offset = (page - 1) * limit;
    const base = role ? this.users.where({ role }) : this.users;
    const [users, agg] = await Promise.all([
      base
        .select(...USER_SELECT)
        .orderBy((u) => u.createdAt.desc())
        .offset(offset)
        .limit(limit)
        .all(),
      base.aggregate((a) => ({ total: a.count() })),
    ]);
    return { users, total: agg.total };
  }

  async remove(id: string): Promise<void> {
    await this.users.where({ id }).deleteFirst();
  }
}
