import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { buildApp } from './app.js';
import { SESSION_COOKIE } from './middleware/auth.js';
import { listReviews } from './modules/reviews/reviews.service.js';

const db = vi.hoisted(() => ({
  place: { findUnique: vi.fn() },
  review: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    aggregate: vi.fn(),
    upsert: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock('./lib/prisma.js', () => ({
  prisma: {
    profile: { findUnique: async () => ({ id: 'student' }) },
    $transaction: (run: (tx: typeof db) => unknown) => run(db),
    $disconnect: vi.fn(),
  },
}));

const placeId = 'ckabcdefghijk123456789012';
const url = `/api/places/${placeId}/reviews`;
let app: FastifyInstance;
let cookies: Record<string, string>;

beforeEach(async () => {
  app = await buildApp({ logger: false });
  cookies = {
    [SESSION_COOKIE]: app.signCookie(
      JSON.stringify({
        profileId: 'student',
        expiresAt: Date.now() + 60000,
      }),
    ),
  };
  db.place.findUnique.mockResolvedValue({ id: placeId });
  db.review.aggregate.mockResolvedValue({ _avg: { rating: 4 }, _count: { rating: 1 } });
});

afterEach(async () => {
  await app.close();
  vi.resetAllMocks();
});

it('allows the web client to preflight a credentialed DELETE', async () => {
  const response = await app.inject({
    method: 'OPTIONS',
    url: url + '/me',
    headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'DELETE' },
  });
  expect(response.headers['access-control-allow-methods']).toContain('DELETE');
  expect(response.headers['access-control-allow-credentials']).toBe('true');
});

it('requires authentication for both writes', async () => {
  expect((await app.inject({ method: 'POST', url, payload: { rating: 4 } })).statusCode).toBe(401);
  expect((await app.inject({ method: 'DELETE', url: url + '/me' })).statusCode).toBe(401);
  expect(db.place.findUnique).not.toHaveBeenCalled();
});

it('rejects invalid IDs, pagination and payloads before querying places', async () => {
  for (const path of ['/api/places/bad/reviews', url + '?page=0', url + '?limit=51']) {
    expect((await app.inject({ method: 'GET', url: path })).statusCode).toBe(400);
  }
  for (const payload of [
    { rating: 0 },
    { rating: 4.5 },
    { rating: 6 },
    { rating: 4, comment: 'x'.repeat(1001) },
    { rating: 4, visitCostInr: -1 },
  ]) {
    expect((await app.inject({ method: 'POST', url, cookies, payload })).statusCode).toBe(400);
  }
  expect(db.place.findUnique).not.toHaveBeenCalled();
});

it('limits every operation to approved places', async () => {
  db.place.findUnique.mockResolvedValue(null);
  expect((await app.inject({ method: 'GET', url })).statusCode).toBe(404);
  expect(
    (await app.inject({ method: 'POST', url, cookies, payload: { rating: 3 } })).statusCode,
  ).toBe(404);
  expect((await app.inject({ method: 'DELETE', url: url + '/me', cookies })).statusCode).toBe(404);
  expect(db.place.findUnique).toHaveBeenCalledWith({
    where: { id: placeId, status: 'approved' },
    select: { id: true },
  });
  expect(db.review.upsert).not.toHaveBeenCalled();
  expect(db.review.deleteMany).not.toHaveBeenCalled();
});

it('paginates public reviews with an explicit author allowlist', async () => {
  const author = { username: 'campus', avatarUrl: null };
  db.review.findMany.mockResolvedValue([{ author, rating: 4 }]);
  const result = await app.inject({ method: 'GET', url: url + '?page=2&limit=5' });
  expect(result.json()).toMatchObject({
    reviews: [{ author, rating: 4 }],
    myReview: null,
    averageRating: 4,
    reviewCount: 1,
  });
  const query = db.review.findMany.mock.calls[0]![0];
  expect(query).toMatchObject({ where: { placeId }, skip: 5, take: 5 });
  expect(query.select.author).toEqual({ select: { username: true, avatarUrl: true } });
  expect(query.select.authorId).toBeUndefined();
  expect(db.review.findUnique).not.toHaveBeenCalled();
});

it('retrieves the signed-in author’s own review even when outside the page', async () => {
  db.review.findMany.mockResolvedValue([]);
  db.review.findUnique.mockResolvedValue({ rating: 4 });
  const page = await listReviews(placeId, 2, 5, 'student');
  expect(page?.myReview).toEqual({ rating: 4 });
  expect(db.review.findUnique).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { placeId_authorId: { placeId, authorId: 'student' } },
    }),
  );
});

it('upserts by session author, clears omitted optional fields and returns fresh stats', async () => {
  db.review.aggregate.mockResolvedValueOnce({ _avg: { rating: 2 }, _count: { rating: 1 } });
  for (const rating of [2, 4]) {
    db.review.upsert.mockResolvedValue({ rating });
    const response = await app.inject({
      method: 'POST',
      url,
      cookies,
      payload: { rating, authorId: 'other' },
    });
    expect(response.json()).toEqual({ review: { rating }, averageRating: rating, reviewCount: 1 });
    expect(db.review.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { placeId_authorId: { placeId, authorId: 'student' } },
        update: { rating, comment: null, visitCostInr: null },
      }),
    );
  }
  expect(db.review.aggregate).toHaveBeenCalledWith({
    where: { placeId },
    _avg: { rating: true },
    _count: { rating: true },
  });
});

it('deletes only the current author’s review and handles an empty result', async () => {
  db.review.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValue({ count: 0 });
  db.review.aggregate.mockResolvedValue({ _avg: { rating: null }, _count: { rating: 0 } });
  const request = { method: 'DELETE' as const, url: url + '/me', cookies };
  expect((await app.inject(request)).json()).toEqual({ averageRating: null, reviewCount: 0 });
  expect(db.review.deleteMany).toHaveBeenCalledWith({ where: { placeId, authorId: 'student' } });
  expect((await app.inject(request)).statusCode).toBe(404);
});
