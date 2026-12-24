/**
 * Copyright (c) 2026 Xiro The Dev <lethanhtrung.trungle@gmail.com>
 *
 * Source Available License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to:
 * - View and study the Software for educational purposes
 * - Fork this repository on GitHub for personal reference
 * - Share links to this repository
 *
 * THE FOLLOWING ARE PROHIBITED:
 * - Using the Software in production or commercial applications
 * - Copying substantial portions of the Software into other projects
 * - Distributing modified versions of the Software
 * - Removing or altering copyright notices
 *
 * For commercial licensing or usage permissions, contact: lethanhtrung.trungle@gmail.com
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 */

import { db as prismaDb } from '@/prisma/db';
type ProductSlug = typeof prismaDb.nativeEnums.public.ProductSlug.Value;
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser, Public, Roles } from '@/common/decorators';
import { RolesGuard } from '@/common/guards';
import {
  CreateReviewDto,
  GetProductReviewsQueryDto,
  ReviewDto,
  ReviewListResponseDto,
  UpdateReviewDto,
} from './dto';
import { ReviewsService } from './services/reviews.service';

@ApiTags('Reviews')
@Controller('products')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post(':slug/reviews')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create review',
    description: 'Create a review for a product. User must have purchased the product.',
  })
  @ApiParam({
    name: 'slug',
    description: 'Product slug',
    enum: ['AO_THUN', 'PAD_CHUOT', 'DAY_DEO', 'MOC_KHOA'],
    example: 'AO_THUN',
  })
  @ApiResponse({
    status: 201,
    description: 'Review created successfully',
    type: ReviewDto,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Conflict - Review already exists' })
  async createReview(
    @Param('slug', new ParseEnumPipe(prismaDb.nativeEnums.public.ProductSlug.members))
    slug: ProductSlug,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateReviewDto,
  ): Promise<ReviewDto> {
    return this.reviewsService.createReview(user.id, slug, dto);
  }

  @Get(':slug/reviews')
  @Public()
  @ApiOperation({
    summary: 'Get product reviews',
    description: 'Get paginated reviews for a product',
  })
  @ApiParam({
    name: 'slug',
    description: 'Product slug',
    enum: ['AO_THUN', 'PAD_CHUOT', 'DAY_DEO', 'MOC_KHOA'],
    example: 'AO_THUN',
  })
  @ApiQuery({
    name: 'page',
    description: 'Page number',
    example: 1,
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Number of items per page',
    example: 10,
    required: false,
    type: Number,
  })
  @ApiResponse({
    status: 200,
    description: 'Reviews retrieved successfully',
    type: ReviewListResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async getProductReviews(
    @Param('slug', new ParseEnumPipe(prismaDb.nativeEnums.public.ProductSlug.members))
    slug: ProductSlug,
    @Query() queryDto: GetProductReviewsQueryDto,
  ): Promise<ReviewListResponseDto> {
    return this.reviewsService.getProductReviews(slug, queryDto);
  }

  @Patch('reviews/:id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update review',
    description: 'Update own review',
  })
  @ApiParam({
    name: 'id',
    description: 'Review ID',
    example: 'clx1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Review updated successfully',
    type: ReviewDto,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async updateReview(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateReviewDto,
  ): Promise<ReviewDto> {
    return this.reviewsService.updateReview(id, user.id, dto);
  }

  @Delete('reviews/:id')
  @UseGuards(RolesGuard)
  @Roles(prismaDb.nativeEnums.public.UserRole.members.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete review',
    description: 'Delete review (Admin only)',
  })
  @ApiParam({
    name: 'id',
    description: 'Review ID',
    example: 'clx1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Review deleted successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async deleteReview(@Param('id') id: string): Promise<{ success: boolean }> {
    return this.reviewsService.deleteReview(id);
  }
}
