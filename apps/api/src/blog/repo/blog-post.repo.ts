import { Injectable } from '@nestjs/common';
import { and, or } from '@prisma/orm-postgres/orm-client';

import { PrismaService } from '@/prisma';
import { BLOG_POST_AUTHOR_SELECT, BLOG_POST_SELECT, type BlogPostRow } from './blog-post.selects';

// Included to-one relations are typed nullable by v8; the FK is NOT NULL in PostgreSQL.
const asRows = (rows: unknown): BlogPostRow[] => rows as BlogPostRow[];
const asRow = (row: unknown): BlogPostRow | null => row as BlogPostRow | null;

export type BlogPostUpdateData = Partial<{
  title: string;
  contentKey: string;
  contentSize: number | null;
  excerpt: string | null;
  coverImage: string | null;
  isPublished: boolean;
  publishedAt: Date | null;
  metaTitle: string | null;
  metaDescription: string | null;
}>;

@Injectable()
export class BlogPostRepo {
  constructor(private readonly prisma: PrismaService) {}

  private withRelations() {
    return this.prisma.orm.public.BlogPost.select(...BLOG_POST_SELECT).include('author', (a) =>
      a.select(...BLOG_POST_AUTHOR_SELECT),
    );
  }

  async findBySlug(slug: string): Promise<BlogPostRow | null> {
    return asRow(await this.withRelations().where({ slug }).first());
  }

  async findById(id: string): Promise<BlogPostRow | null> {
    return asRow(await this.withRelations().where({ id }).first());
  }

  async findAll(options?: {
    isPublished?: boolean;
    page?: number;
    pageSize?: number;
    authorId?: string;
  }): Promise<{ posts: BlogPostRow[]; total: number }> {
    const { isPublished, page = 1, pageSize = 10, authorId } = options || {};
    const base = this.withRelations()
      .with((q) => isPublished !== undefined && q.where({ isPublished }))
      .with((q) => authorId && q.where({ authorId }));
    const countBase = this.prisma.orm.public.BlogPost.with(
      (q) => isPublished !== undefined && q.where({ isPublished }),
    ).with((q) => authorId && q.where({ authorId }));

    const [posts, agg] = await Promise.all([
      base
        .orderBy((p) => p.publishedAt.desc())
        .offset((page - 1) * pageSize)
        .limit(pageSize)
        .all(),
      countBase.aggregate((a) => ({ total: a.count() })),
    ]);
    return { posts: asRows(posts), total: agg.total };
  }

  async search(
    query: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ posts: BlogPostRow[]; total: number }> {
    const { page = 1, pageSize = 10 } = options || {};
    const pattern = `%${query}%`;

    // ponytail: insensitive contains, not full-text — swap to Postgres tsvector when search volume demands it
    const base = this.withRelations().where((p) =>
      and(p.isPublished.eq(true), or(p.title.ilike(pattern), p.excerpt.ilike(pattern))),
    );
    const countBase = this.prisma.orm.public.BlogPost.where((p) =>
      and(p.isPublished.eq(true), or(p.title.ilike(pattern), p.excerpt.ilike(pattern))),
    );

    const [posts, agg] = await Promise.all([
      base
        .orderBy((p) => p.publishedAt.desc())
        .offset((page - 1) * pageSize)
        .limit(pageSize)
        .all(),
      countBase.aggregate((a) => ({ total: a.count() })),
    ]);
    return { posts: asRows(posts), total: agg.total };
  }

  async create(data: {
    slug: string;
    title: string;
    contentKey: string;
    contentSize: number | null;
    excerpt: string | null;
    coverImage: string | null;
    authorId: string;
    isPublished: boolean;
    publishedAt: Date | null;
    metaTitle: string | null;
    metaDescription: string | null;
  }): Promise<BlogPostRow> {
    const required3 = asRow(await this.withRelations().create(data));
    if (required3 === null) throw new Error('Record not found');
    return required3;
  }

  async update(id: string, data: BlogPostUpdateData): Promise<BlogPostRow> {
    const required2 = asRow(await this.withRelations().where({ id }).updateFirst(data));
    if (required2 === null) throw new Error('Record not found');
    return required2;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.orm.public.BlogPost.where({ id }).deleteFirst();
  }

  async incrementViewCount(id: string): Promise<BlogPostRow> {
    const required1 = asRow(
      await this.withRelations()
        .where({ id })
        .updateFirst((p, { fns }) => ({
          viewCount: fns.raw`${p.viewCount} + 1`.returns('pg/int4@1'),
        })),
    );
    if (required1 === null) throw new Error('Record not found');
    return required1;
  }
}
