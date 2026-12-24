import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma';
import { REVIEW_SELECT, type ReviewWithRelations } from './review.selects';

@Injectable()
export class ReviewRepo {
  constructor(private readonly prisma: PrismaService) {}

  private withRelations() {
    return this.prisma.orm.public.Review.select(...REVIEW_SELECT)
      .include('user', (u) => u.select('id', 'fullName', 'avatar'))
      .include('product', (p) => p.select('id', 'slug'));
  }

  async create(data: {
    userId: string;
    productId: string;
    rating: number;
    comment?: string | null;
  }): Promise<ReviewWithRelations> {
    return this.withRelations().create({
      userId: data.userId,
      productId: data.productId,
      rating: data.rating,
      comment: data.comment || null,
    }) as Promise<ReviewWithRelations>;
  }

  async findById(id: string): Promise<ReviewWithRelations | null> {
    return this.withRelations()
      .where({ id })
      .first() as unknown as Promise<ReviewWithRelations | null>;
  }

  async findByProductId(
    productId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ reviews: ReviewWithRelations[]; total: number }> {
    const base = this.withRelations().where({ productId });
    const [reviews, agg] = await Promise.all([
      base
        .orderBy((r) => r.createdAt.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all(),
      this.prisma.orm.public.Review.where({ productId }).aggregate((a) => ({ total: a.count() })),
    ]);
    return { reviews: reviews as ReviewWithRelations[], total: agg.total };
  }

  async findByUserAndProduct(userId: string, productId: string) {
    return this.prisma.orm.public.Review.where({ userId, productId }).first();
  }

  async update(
    id: string,
    data: { rating?: number; comment?: string | null },
  ): Promise<ReviewWithRelations> {
    const required1 = (await this.withRelations()
      .where({ id })
      .updateFirst(data)) as unknown as ReviewWithRelations | null;
    if (required1 === null) throw new Error('Record not found');
    return required1;
  }

  // ponytail: callers only need the delete to happen; the old row return was never used
  async delete(id: string): Promise<void> {
    await this.prisma.orm.public.Review.where({ id }).deleteFirst();
  }

  async calculateProductRating(productId: string): Promise<{
    ratingValue: number;
    ratingCount: number;
  }> {
    const reviews = await this.prisma.orm.public.Review.where({ productId }).select('rating').all();

    if (reviews.length === 0) {
      return { ratingValue: 0, ratingCount: 0 };
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    return { ratingValue: totalRating / reviews.length, ratingCount: reviews.length };
  }
}
