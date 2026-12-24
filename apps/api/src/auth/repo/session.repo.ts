import { SessionStatus } from '@/prisma/enums';
import type { Device, Session, User } from '@/prisma/models';
import { Injectable } from '@nestjs/common';
import { and } from '@prisma/orm-postgres/orm-client';

import { PrismaService } from '@/prisma';

type SessionWithDevice = Session & {
  device: Device | null;
};

type SessionWithRelations = Session & {
  user: User;
  device: Device | null;
};

@Injectable()
export class SessionRepo {
  constructor(private readonly prisma: PrismaService) {}

  private get sessions() {
    return this.prisma.orm.public.Session;
  }

  async create(
    data: {
      userId: string;
      token: string;
      refreshToken?: string;
      deviceId?: string;
      ipAddress?: string;
      userAgent?: string;
      expiresAt: Date;
    },
    id?: string,
  ): Promise<Session> {
    return this.sessions.create({
      ...(id ? { id } : {}),
      userId: data.userId,
      token: data.token,
      refreshToken: data.refreshToken,
      deviceId: data.deviceId,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      expiresAt: data.expiresAt,
      status: SessionStatus.ACTIVE,
    });
  }

  async findById(id: string): Promise<SessionWithRelations | null> {
    return this.sessions.where({ id }).include('user').include('device').first();
  }

  async findByToken(token: string): Promise<SessionWithRelations | null> {
    return this.sessions.where({ token }).include('user').include('device').first();
  }

  async findByRefreshToken(refreshToken: string): Promise<SessionWithRelations | null> {
    return this.sessions.where({ refreshToken }).include('user').include('device').first();
  }

  async findByUserId(userId: string): Promise<SessionWithDevice[]> {
    return this.sessions
      .where((s) =>
        and(s.userId.eq(userId), s.status.eq(SessionStatus.ACTIVE), s.expiresAt.gt(new Date())),
      )
      .include('device')
      .orderBy((s) => s.createdAt.desc())
      .all();
  }

  async revoke(id: string): Promise<Session | null> {
    return this.sessions
      .where({ id })
      .updateFirst({ status: SessionStatus.REVOKED, revokedAt: new Date() });
  }

  async revokeAllByUserId(userId: string): Promise<void> {
    await this.sessions
      .where({ userId, status: SessionStatus.ACTIVE })
      .updateAll({ status: SessionStatus.REVOKED, revokedAt: new Date() });
  }

  async updateRefreshToken(id: string, refreshToken: string): Promise<Session | null> {
    return this.sessions.where({ id }).updateFirst({ refreshToken });
  }

  async cleanupExpired(): Promise<number> {
    return this.sessions
      .where((s) => and(s.status.eq(SessionStatus.ACTIVE), s.expiresAt.lt(new Date())))
      .updateAndCount({ status: SessionStatus.EXPIRED });
  }
}
