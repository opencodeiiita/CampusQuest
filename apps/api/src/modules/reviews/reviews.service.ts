import type { CreateReviewInput } from '@campusquest/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const reviewFields = {
  id: true,
  rating: true,
  comment: true,
  visitCostInr: true,
  updatedAt: true,
} satisfies Prisma.ReviewSelect;

async function approved(tx: Prisma.TransactionClient, placeId: string) {
  return tx.place.findUnique({
    where: { id: placeId, status: 'approved' },
    select: { id: true },
  });
}

async function stats(tx: Prisma.TransactionClient, placeId: string) {
  const { _avg, _count } = await tx.review.aggregate({
    where: { placeId },
    _avg: { rating: true },
    _count: { rating: true },
  });
  return { averageRating: _avg.rating, reviewCount: _count.rating };
}

export function listReviews(placeId: string, page: number, limit: number, authorId?: string) {
  return prisma.$transaction(
    async (tx) => {
      if (!(await approved(tx, placeId))) return null;
      const reviews = await tx.review.findMany({
        where: { placeId },
        select: {
          ...reviewFields,
          author: { select: { username: true, avatarUrl: true } },
        },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      });
      // The author's review may be on a different page.
      const myReview = authorId
        ? await tx.review.findUnique({
            where: { placeId_authorId: { placeId, authorId } },
            select: reviewFields,
          })
        : null;
      return { reviews, myReview, page, limit, ...(await stats(tx, placeId)) };
    },
    { isolationLevel: 'RepeatableRead' },
  );
}

export function saveReview(placeId: string, authorId: string, input: CreateReviewInput) {
  const data = {
    rating: input.rating,
    comment: input.comment || null,
    visitCostInr: input.visitCostInr ?? null,
  };
  return prisma.$transaction(async (tx) => {
    if (!(await approved(tx, placeId))) return null;
    const review = await tx.review.upsert({
      where: { placeId_authorId: { placeId, authorId } },
      create: { placeId, authorId, ...data },
      update: data,
      select: reviewFields,
    });
    return { review, ...(await stats(tx, placeId)) };
  });
}

export function deleteReview(placeId: string, authorId: string) {
  return prisma.$transaction(async (tx) => {
    if (!(await approved(tx, placeId))) return null;
    const { count } = await tx.review.deleteMany({ where: { placeId, authorId } });
    if (!count) return null;
    return stats(tx, placeId);
  });
}
