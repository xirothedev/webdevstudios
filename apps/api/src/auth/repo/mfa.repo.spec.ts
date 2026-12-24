import { describe, expect, test } from 'bun:test';
import * as argon2 from 'argon2';

import { MfaRepo } from './mfa.repo';

type Overrides = {
  MfaMethod?: Record<string, unknown>;
  MfaBackupCode?: Record<string, unknown>;
  User?: Record<string, unknown>;
};

const makeRepo = (overrides: Overrides = {}) => {
  const calls: string[] = [];
  const prisma = {
    orm: {
      public: {
        MfaMethod: {
          where: () => ({
            select: () => ({ first: async () => null }),
            updateFirst: async (data: Record<string, unknown>) => {
              calls.push(`method-update:${JSON.stringify(data)}`);
              return {};
            },
          }),
          create: async (data: Record<string, unknown>) => {
            calls.push(`method-create:${JSON.stringify(data)}`);
            return { id: 'm1', ...data };
          },
          ...overrides.MfaMethod,
        },
        MfaBackupCode: {
          where: () => ({
            all: async () => [] as { id: string; code: string; isUsed: boolean }[],
            updateFirst: async (data: Record<string, unknown>) => {
              calls.push(`code-consume:${JSON.stringify(data)}`);
              return {};
            },
          }),
          createAll: async (data: { userId: string; code: string }[]) => {
            calls.push(`codes-create:${JSON.stringify(data)}`);
            return [];
          },
          ...overrides.MfaBackupCode,
        },
        User: {
          where: () => ({ select: () => ({ first: async () => null }) }),
          ...overrides.User,
        },
      },
    },
  };
  return { calls, repo: new MfaRepo(prisma as never) };
};

describe('MfaRepo.resolveSecret', () => {
  test('prefers the active TOTP method over the legacy column', async () => {
    const { calls, repo } = makeRepo({
      MfaMethod: {
        where: () => ({
          select: () => ({
            first: async () => ({ id: 'm1', secret: 'METHOD_SECRET', isVerified: true }),
          }),
        }),
      },
      User: {
        where: () => {
          throw new Error('legacy lookup must not run when a method secret exists');
        },
      },
    });

    expect(await repo.resolveSecret('user-1')).toBe('METHOD_SECRET');
    expect(calls).toHaveLength(0);
  });

  test('falls back to the legacy User.mfaSecret when no active method exists', async () => {
    const { repo } = makeRepo({
      User: {
        where: () => ({ select: () => ({ first: async () => ({ mfaSecret: 'LEGACY_SECRET' }) }) }),
      },
    });

    expect(await repo.resolveSecret('user-1')).toBe('LEGACY_SECRET');
  });

  test('returns null for users with no MFA configured at all', async () => {
    const { repo } = makeRepo();

    expect(await repo.resolveSecret('user-1')).toBeNull();
  });
});

describe('MfaRepo.verifyBackupCodeAndConsume', () => {
  test('a backup code is consumed exactly once', async () => {
    const hashed = await argon2.hash('11111111');
    const rows = [{ id: 'bk-1', code: hashed, isUsed: false }];
    const consumedAt: Date[] = [];
    const { calls, repo } = makeRepo({
      MfaBackupCode: {
        where: () => ({
          all: async () => rows.filter((row) => !row.isUsed),
          updateFirst: async (data: Record<string, unknown>) => {
            const row = rows.find((r) => r.id === 'bk-1');
            if (!row) throw new Error('unknown code');
            row.isUsed = true;
            consumedAt.push(data.usedAt as Date);
            calls.push('code-consume:bk-1');
            return {};
          },
        }),
      },
    });

    expect(await repo.verifyBackupCodeAndConsume('user-1', '11111111')).toBe(true);
    expect(await repo.verifyBackupCodeAndConsume('user-1', '11111111')).toBe(false);
    expect(consumedAt[0]).toBeInstanceOf(Date);
    expect(calls.filter((c) => c.startsWith('code-consume'))).toEqual(['code-consume:bk-1']);
  });

  test('returns false when no stored code matches', async () => {
    const { repo } = makeRepo({
      MfaBackupCode: {
        where: () => ({
          all: async () => [{ id: 'bk-1', code: await argon2.hash('99999999'), isUsed: false }],
        }),
      },
    });

    expect(await repo.verifyBackupCodeAndConsume('user-1', '11111111')).toBe(false);
  });
});

describe('MfaRepo.provisionTotp & activateTotp', () => {
  test('provisioning stores an unverified inactive method plus all hashed codes', async () => {
    const { calls, repo } = makeRepo();

    await repo.provisionTotp('user-1', 'BASE32SECRET', ['hash-a', 'hash-b']);

    expect(
      calls.some(
        (c) =>
          c.includes('"methodType":"TOTP"') &&
          c.includes('"secret":"BASE32SECRET"') &&
          c.includes('"isActive":false') &&
          c.includes('"isVerified":false'),
      ),
    ).toBe(true);
    const codesCall = calls.find((c) => c.startsWith('codes-create'));
    expect(JSON.parse(codesCall!.slice('codes-create:'.length))).toMatchObject([
      { userId: 'user-1', code: 'hash-a' },
      { userId: 'user-1', code: 'hash-b' },
    ]);
  });

  test('activation flips the method to verified and active', async () => {
    const { calls, repo } = makeRepo();

    await repo.activateTotp('m1');

    expect(calls).toContain('method-update:{"isVerified":true,"isActive":true}');
  });
});
