// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getCurrentUser } from '../../lib/auth';
import { mockPlaces } from '../../lib/mockPlaces';
import PlaceDetailSheet from './PlaceDetailSheet';
import ReviewSection from './ReviewSection';

vi.mock('../../lib/auth', () => ({ getCurrentUser: vi.fn() }));

const request = vi.fn();
const placeId = 'ckabcdefghijk123456789012';
const student = {
  id: 'student',
  username: 'student',
  email: '',
  displayName: '',
  avatarUrl: null,
  role: 'student' as const,
};
const empty = {
  page: 1,
  limit: 5,
  reviews: [],
  reviewCount: 0,
  averageRating: null,
  myReview: null,
};
const review = {
  id: 'r1',
  rating: 4,
  comment: 'Good tea',
  visitCostInr: 0,
  updatedAt: 'today',
  author: { username: 'cat', avatarUrl: '/cat.png' },
};
const saved = { ...empty, reviews: [review], reviewCount: 1, averageRating: 4, myReview: review };
const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.stubGlobal('fetch', request);
  vi.mocked(getCurrentUser).mockResolvedValue(student);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it('skips session and review calls for a place without a database ID', () => {
  render(<ReviewSection />);
  expect(screen.getByText(/unavailable for sample places/)).toBeTruthy();
  expect(request).not.toHaveBeenCalled();
  expect(getCurrentUser).not.toHaveBeenCalled();
});

it('checks the session again when the same place reopens', async () => {
  request.mockImplementation(async () => Response.json(empty));
  vi.mocked(getCurrentUser).mockResolvedValueOnce(null);
  const { container } = render(<PlaceDetailSheet place={{ ...mockPlaces[0]!, id: placeId }} />);
  const dialog = container.querySelector('dialog')!;
  dialog.querySelector<HTMLElement>('.place-info')!.scrollTo = vi.fn();
  expect(request).not.toHaveBeenCalled();
  expect(getCurrentUser).not.toHaveBeenCalled();

  dialog.open = true;
  fireEvent(dialog, new Event('toggle'));
  expect(await screen.findByText(/Sign in to rate/)).toBeTruthy();
  dialog.open = false;
  fireEvent(dialog, new Event('toggle'));
  dialog.open = true;
  fireEvent(dialog, new Event('toggle'));
  expect(await screen.findByRole('button', { name: 'Post review' })).toBeTruthy();
  expect(getCurrentUser).toHaveBeenCalledTimes(2);
});

it('lets guests page through public reviews with avatars and ratings', async () => {
  const user = userEvent.setup();
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  request
    .mockResolvedValueOnce(Response.json({ ...saved, reviewCount: 6, myReview: null }))
    .mockResolvedValueOnce(Response.json({ ...empty, page: 2, reviewCount: 6 }));
  render(<ReviewSection placeId={placeId} />);
  expect(await screen.findByText('@cat')).toBeTruthy();
  expect(screen.getByText(/Sign in to rate/)).toBeTruthy();
  expect(screen.getByText('Visit cost ₹0')).toBeTruthy();
  expect(screen.getAllByRole('img', { name: '4 out of 5 stars' })).toHaveLength(2);
  expect(screen.queryByRole('radiogroup')).toBeNull();
  await user.click(button('Next'));
  await screen.findByRole('button', { name: 'Previous' });
  expect(request.mock.calls[1]![0]).toContain('page=2');
  expect(screen.queryByText('@cat')).toBeNull();
});

it('posts a rating, edits the saved review and deletes it', async () => {
  const user = userEvent.setup();
  request
    .mockResolvedValueOnce(Response.json(empty))
    .mockResolvedValueOnce(Response.json({ review }))
    .mockResolvedValueOnce(Response.json(saved))
    .mockResolvedValueOnce(Response.json({ review }))
    .mockResolvedValueOnce(Response.json(saved))
    .mockResolvedValueOnce(Response.json({ reviewCount: 0, averageRating: null }))
    .mockResolvedValueOnce(Response.json(empty));
  render(<ReviewSection placeId={placeId} />);
  await user.click(await screen.findByRole('radio', { name: 'Rate 4 out of 5 stars' }));
  await user.type(screen.getByRole('textbox'), 'Good tea');
  await user.type(screen.getByRole('spinbutton'), '0');
  await user.click(button('Post review'));
  expect(await screen.findByText('1 review')).toBeTruthy();
  expect(JSON.parse(request.mock.calls[1]![1].body)).toEqual({
    rating: 4,
    comment: 'Good tea',
    visitCostInr: 0,
  });
  expect(screen.getByDisplayValue('Good tea')).toBeTruthy();
  await user.clear(screen.getByRole('textbox'));
  await user.click(button('Update review'));
  await screen.findByText('1 review');
  expect(JSON.parse(request.mock.calls[3]![1].body).comment).toBe('');
  await user.click(button('Delete review'));
  await screen.findByText('0 reviews');
  expect(request.mock.calls[5]![0]).toContain('/reviews/me');
  expect(request.mock.calls[5]![1]).toMatchObject({ method: 'DELETE', credentials: 'include' });
});

it('keeps public reviews visible when a write returns 401', async () => {
  const user = userEvent.setup();
  request
    .mockResolvedValueOnce(Response.json(saved))
    .mockResolvedValueOnce(new Response(null, { status: 401 }));
  render(<ReviewSection placeId={placeId} />);
  await user.click(await screen.findByRole('button', { name: 'Delete review' }));
  expect(await screen.findByText(/Sign in to rate/)).toBeTruthy();
  expect(screen.getByText('@cat')).toBeTruthy();
  expect(screen.queryByRole('radiogroup')).toBeNull();
});

it('retries a failed request and ignores a late response from a previous place', async () => {
  const user = userEvent.setup();
  let resolve!: (response: Response) => void;
  request
    .mockReturnValueOnce(
      new Promise<Response>((done) => {
        resolve = done;
      }),
    )
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json(empty));
  const { rerender } = render(<ReviewSection placeId={placeId} />);
  rerender(<ReviewSection placeId="ckabcdefghijk123456789013" />);
  await user.click(await screen.findByRole('button', { name: 'Retry' }));
  resolve(Response.json(saved));
  await waitFor(() => expect(screen.getByText('0 reviews')).toBeTruthy());
  expect(screen.queryByText('@cat')).toBeNull();
});
