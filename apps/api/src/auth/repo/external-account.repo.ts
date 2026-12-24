import { db as prismaDb } from '@/prisma/db';
type OAuthProvider = typeof prismaDb.nativeEnums.public.OAuthProvider.Value;
import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime';
import type { Contract } from '@/prisma/contract.d.js';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma';
import { USER_SELECT, type UserRow } from '@/users/repo';

export type ExternalAccountRow = {
  id: string;
  provider: OAuthProvider;
  providerId: string;
  providerEmail: string | null;
  user: UserRow | null;
};

export type ExternalAccountIdentity = {
  provider: OAuthProvider;
  providerId: string;
};

@Injectable()
export class ExternalAccountRepo {
  constructor(private readonly prisma: PrismaService) {}

  private accounts(tx?: PostgresTransactionContext<Contract>) {
    return (tx ?? this.prisma).orm.public.ExternalAccount;
  }

  private users(tx?: PostgresTransactionContext<Contract>) {
    return (tx ?? this.prisma).orm.public.User;
  }

  async findByProvider(
    identity: ExternalAccountIdentity,
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<ExternalAccountRow | null> {
    return this.accounts(tx)
      .where({ provider: identity.provider, providerId: identity.providerId })
      .include('user', (u) => u.select(...USER_SELECT))
      .first();
  }

  /**
   * Resolves the user behind an OAuth login in one atomic unit: returning
   * accounts only refresh providerEmail (avatar stays untouched), unknown
   * links attach to the exact-email match, otherwise a verified user is
   * created with the provider avatar.
   */
  async findOrLinkOrCreate(
    profile: {
      provider: OAuthProvider;
      providerId: string;
      email: string;
      name?: string;
      picture?: string;
    },
    tx?: PostgresTransactionContext<Contract>,
  ): Promise<UserRow> {
    return tx
      ? this.resolve(tx, profile)
      : this.prisma.transaction((t) => this.resolve(t, profile));
  }

  private async resolve(
    tx: PostgresTransactionContext<Contract>,
    profile: {
      provider: OAuthProvider;
      providerId: string;
      email: string;
      name?: string;
      picture?: string;
    },
  ): Promise<UserRow> {
    const { provider, providerId, email, name, picture } = profile;
    const identity = { provider, providerId };
    const accounts = this.accounts(tx);
    const users = this.users(tx);

    const existing = await this.findByProvider(identity, tx);

    if (existing) {
      await accounts.where({ provider, providerId }).updateFirst({ providerEmail: email });
      if (existing.user) return existing.user;
    }

    const linked = await users
      .where({ email })
      .select(...USER_SELECT)
      .first();
    if (linked) {
      await accounts.create({ provider, providerId, providerEmail: email, userId: linked.id });
      return linked;
    }

    const created = await users.select(...USER_SELECT).create({
      email,
      fullName: name,
      emailVerified: true,
      ...(picture ? { avatar: picture } : {}),
    });
    await accounts.create({ provider, providerId, providerEmail: email, userId: created.id });
    return created;
  }
}
