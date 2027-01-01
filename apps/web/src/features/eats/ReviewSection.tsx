import { useEffect, useState, type FormEvent } from 'react';
import RetroButton from '../../components/RetroButton';
import StarRating from '../../components/StarRating';
import { getCurrentUser } from '../../lib/auth';

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  visitCostInr: number | null;
  updatedAt: string;
}

interface ReviewPage {
  reviews: (Review & { author: { username: string; avatarUrl: string | null } })[];
  myReview: Review | null;
  averageRating: number | null;
  reviewCount: number;
  page: number;
  limit: number;
}

const api = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

export default function ReviewSection({ placeId }: { placeId?: string }) {
  return (
    <section aria-label="Reviews">
      <h3>Reviews</h3>
      {placeId ? (
        <PlaceReviews key={placeId} placeId={placeId} />
      ) : (
        <p className="text-sm text-muted">Reviews are unavailable for sample places.</p>
      )}
    </section>
  );
}

function PlaceReviews({ placeId }: { placeId: string }) {
  const url = `${api}/api/places/${placeId}/reviews`;
  const [session, setSession] = useState<'loading' | 'guest' | 'signedIn' | 'error'>('loading');
  const [data, setData] = useState<ReviewPage>();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getCurrentUser().then(
      (user) => {
        if (active) setSession(user ? 'signedIn' : 'guest');
      },
      () => {
        if (active) setSession('error');
      },
    );
    return () => {
      active = false;
    };
  }, [revision]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setFailed(false);
    async function load() {
      const response = await fetch(`${url}?page=${page}&limit=5`, {
        credentials: 'include',
        signal,
      });
      if (!response.ok) throw new Error('Reviews unavailable');
      const result: ReviewPage = await response.json();
      if (!signal.aborted) setData(result);
    }
    load().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [url, page, revision]);

  function reload() {
    setData(undefined);
    setPage(1);
    setRevision((value) => value + 1);
  }

  async function write(body?: string) {
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(body ? url : url + '/me', {
        credentials: 'include',
        ...(body
          ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
          : { method: 'DELETE' }),
      });
      if (response.status === 401) {
        setSession('guest');
        setNotice('Your session expired.');
        return;
      }
      if (!response.ok) throw new Error('Review request failed');
      setNotice(body ? 'Review saved.' : 'Review deleted.');
      reload();
    } catch {
      setNotice('Could not change the review. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const loading = data?.page !== page;
  return (
    <div className="space-y-4 text-sm">
      {notice && <p role="status">{notice}</p>}
      {failed ? (
        <p role="alert">
          Could not load reviews.{' '}
          <button type="button" className="underline" onClick={reload}>
            Retry
          </button>
        </p>
      ) : loading || !data ? (
        <p role="status">Loading reviews…</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {data.averageRating !== null && (
              <>
                <StarRating readOnly value={data.averageRating} size="sm" />
                <strong>{data.averageRating.toFixed(1)} / 5</strong>
              </>
            )}
            <span>
              {data.reviewCount} {data.reviewCount === 1 ? 'review' : 'reviews'}
            </span>
          </div>
          <ul className="space-y-3">
            {data.reviews.map(({ id, author, rating, comment, visitCostInr }) => (
              <li key={id} className="space-y-2 border-l-4 border-pixel bg-surface p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {author.avatarUrl && <img src={author.avatarUrl} alt="" className="size-8" />}
                  <strong>@{author.username}</strong>
                  <StarRating readOnly value={rating} size="sm" />
                </div>
                {comment && <p className="whitespace-pre-wrap wrap-anywhere">{comment}</p>}
                {visitCostInr !== null && <p className="text-muted">Visit cost ₹{visitCostInr}</p>}
              </li>
            ))}
          </ul>
          {(page > 1 || data.reviewCount > data.limit) && (
            <div className="flex justify-between gap-2">
              <RetroButton disabled={busy || page === 1} onClick={() => setPage(page - 1)}>
                Previous
              </RetroButton>
              <RetroButton
                disabled={busy || page * data.limit >= data.reviewCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </RetroButton>
            </div>
          )}
        </>
      )}
      {session === 'guest' && <p>Sign in to rate and review this place.</p>}
      {session === 'error' && (
        <p role="alert">
          Could not check sign-in.{' '}
          <button type="button" onClick={reload} className="underline">
            Retry
          </button>
        </p>
      )}
      {session === 'signedIn' && data && (
        <ReviewForm
          key={data.myReview?.updatedAt}
          review={data.myReview}
          disabled={busy || (loading && !failed)}
          write={write}
        />
      )}
    </div>
  );
}

function ReviewForm({
  review,
  disabled,
  write,
}: {
  review: Review | null;
  disabled: boolean;
  write: (body?: string) => Promise<void>;
}) {
  const [rating, setRating] = useState(review?.rating ?? 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const cost = form.get('cost');
    void write(
      JSON.stringify({
        rating,
        comment: form.get('comment'),
        visitCostInr: cost ? Number(cost) : undefined,
      }),
    );
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={disabled} className="min-w-0 space-y-3">
        <legend className="font-bold">Your review</legend>
        <StarRating value={rating} onChange={setRating} />
        <label className="block">
          Comment (optional)
          <textarea
            name="comment"
            maxLength={1000}
            defaultValue={review?.comment ?? ''}
            className="block w-full border-2 border-pixel bg-card p-2"
          />
        </label>
        <label className="block">
          Visit cost in ₹ (optional)
          <input
            name="cost"
            type="number"
            min={0}
            max={10000}
            defaultValue={review?.visitCostInr ?? ''}
            className="block min-h-11 w-full border-2 border-pixel bg-card px-2"
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <RetroButton type="submit" variant="primary" disabled={!rating}>
            {review ? 'Update review' : 'Post review'}
          </RetroButton>
          {review && <RetroButton onClick={() => void write()}>Delete review</RetroButton>}
        </div>
      </fieldset>
    </form>
  );
}
