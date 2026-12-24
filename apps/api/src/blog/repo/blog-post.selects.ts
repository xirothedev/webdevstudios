import type { Models } from '@/prisma/contract.d.js';

export const BLOG_POST_SELECT = [
  'id',
  'slug',
  'title',
  'contentKey',
  'contentSize',
  'excerpt',
  'coverImage',
  'isPublished',
  'publishedAt',
  'viewCount',
  'metaTitle',
  'metaDescription',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Models.public_BlogPost)[];

export const BLOG_POST_AUTHOR_SELECT = ['id', 'fullName', 'avatar'] as const;

export type BlogPostRow = Pick<Models.public_BlogPost, (typeof BLOG_POST_SELECT)[number]> & {
  author: Pick<Models.public_User, (typeof BLOG_POST_AUTHOR_SELECT)[number]>;
};
export type BlogPostRowWithContent = BlogPostRow & { content: string };
