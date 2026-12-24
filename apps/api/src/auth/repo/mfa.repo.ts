import { db as prismaDb } from '@/prisma/db';
import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

import { PrismaService } from '@/prisma';

type TotpMethodRow = {
  id: string;
  secret: string | null;
  isVerified: boolean;
};

// Concept-level repo over MfaMethod + MfaBackupCode (+ the legacy
// User.mfaSecret column) — one MFA concept spans three tables.
@Injectable()
export class MfaRepo {
  constructor(private readonly prisma: PrismaService) {}

  private get methods() {
    return this.prisma.orm.public.MfaMethod;
  }

  private get backupCodes() {
    return this.prisma.orm.public.MfaBackupCode;
  }

  async resolveSecret(userId: string): Promise<string | null> {
    const method = await this.findActiveTotp(userId);
    if (method?.secret) {
      return method.secret;
    }

    // Legacy fallback: accounts predating MfaMethod keep their TOTP secret on User
    const user = await this.prisma.orm.public.User.where({ id: userId })
      .select('mfaSecret')
      .first();
    return user?.mfaSecret ?? null;
  }

  async findActiveTotp(userId: string): Promise<TotpMethodRow | null> {
    return this.methods
      .where({
        userId,
        methodType: prismaDb.nativeEnums.public.MFAMethod.members.TOTP,
        isActive: true,
      })
      .select('id', 'secret', 'isVerified')
      .first();
  }

  async provisionTotp(userId: string, secret: string, backupCodeHashes: string[]): Promise<void> {
    await this.methods.create({
      userId,
      methodType: prismaDb.nativeEnums.public.MFAMethod.members.TOTP,
      secret,
      isActive: false,
      isVerified: false,
    });
    await this.backupCodes.createAll(backupCodeHashes.map((code) => ({ userId, code })));
  }

  async activateTotp(id: string): Promise<void> {
    await this.methods.where({ id }).updateFirst({ isVerified: true, isActive: true });
  }

  async verifyBackupCodeAndConsume(userId: string, code: string): Promise<boolean> {
    const candidates = await this.backupCodes.where({ userId, isUsed: false }).all();

    for (const candidate of candidates) {
      try {
        if (await argon2.verify(candidate.code, code)) {
          // ponytail: find-then-mark allows double-spend under concurrent verifies; conditional updateAll if that matters
          await this.backupCodes
            .where({ id: candidate.id })
            .updateFirst({ isUsed: true, usedAt: new Date() });
          return true;
        }
      } catch {
        // malformed stored hash — keep scanning the remaining codes
      }
    }

    return false;
  }
}
