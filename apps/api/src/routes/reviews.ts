import { createReviewSchema } from '@campusquest/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { deleteReview, listReviews, saveReview } from '../modules/reviews/reviews.service.js';

const params = z.object({ id: z.string().cuid() });
const pagination = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function reviewsRoutes(app: FastifyInstance, options: { allowedOrigins: string[] }) {
  app.addHook('onRequest', async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { origin } = request.headers;
    if (
      ['POST', 'DELETE'].includes(request.method) &&
      origin &&
      !options.allowedOrigins.includes(origin)
    ) {
      return reply.code(403).send({ error: 'Origin not allowed' });
    }
  });

  app.get('/:id/reviews', { preHandler: optionalAuth }, async (request, reply) => {
    const place = params.safeParse(request.params);
    const query = pagination.safeParse(request.query);
    if (!place.success || !query.success) {
      return reply.code(400).send({ error: 'Invalid place ID or pagination' });
    }
    const result = await listReviews(
      place.data.id,
      query.data.page,
      query.data.limit,
      request.user?.id,
    );
    return result ?? reply.code(404).send({ error: 'Place not found' });
  });

  app.post('/:id/reviews', { preHandler: requireAuth }, async (request, reply) => {
    const place = params.safeParse(request.params);
    const body = createReviewSchema.safeParse(request.body);
    if (!place.success || !body.success) {
      return reply.code(400).send({ error: 'Invalid place ID or review' });
    }
    const result = await saveReview(place.data.id, request.user!.id, body.data);
    return result ?? reply.code(404).send({ error: 'Place not found' });
  });

  app.delete('/:id/reviews/me', { preHandler: requireAuth }, async (request, reply) => {
    const place = params.safeParse(request.params);
    if (!place.success) return reply.code(400).send({ error: 'Invalid place ID' });
    const result = await deleteReview(place.data.id, request.user!.id);
    return result ?? reply.code(404).send({ error: 'Review not found' });
  });
}
