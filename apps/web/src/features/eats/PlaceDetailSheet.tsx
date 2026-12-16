import { useEffect } from 'react';
import RetroButton from '../../components/RetroButton';
import type { Place } from '../../lib/mockPlaces';

interface PlaceDetailSheetProps {
  place: Place | null;
  onClose: () => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export default function PlaceDetailSheet({ place, onClose }: PlaceDetailSheetProps) {
  useEffect(() => {
    if (!place) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [place, onClose]);

  if (!place) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-title"
    >
      <button
        type="button"
        aria-label="Close place details"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
      />

      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto border-l-4 border-pixel bg-card p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b-2 border-pixel/20 pb-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="badge text-ink uppercase">{place.category}</span>
              <span
                className={`badge ${
                  place.isOpenPlaceholder ? 'text-open-green' : 'text-closed-red'
                }`}
              >
                {place.isOpenPlaceholder ? 'Open now' : 'Closed'}
              </span>
              {place.isLateNight && <span className="badge text-gold-xp">Late Night</span>}
            </div>
            <h2 id="place-detail-title" className="text-ink">
              {place.name}
            </h2>
          </div>

          <RetroButton onClick={onClose} aria-label="Close detail sheet">
            X
          </RetroButton>
        </div>

        <p className="mt-4 text-sm text-muted">{place.description}</p>

        <section className="mt-5">
          <h3 className="text-ink">Location</h3>
          <p className="mt-1 text-sm text-muted">{place.address}</p>
          <p className="mt-1 text-xs text-muted">
            Zone: {place.zone} · Avg Rs. {place.avgCostForTwo} for two
          </p>
        </section>

        <section className="mt-5">
          <h3 className="text-ink">Timings</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {place.hours.map((hour) => (
              <li
                key={hour.dayOfWeek}
                className="flex items-center justify-between border-b border-pixel/10 py-1"
              >
                <span className="font-medium text-ink">{DAY_LABELS[hour.dayOfWeek]}</span>
                <span className="text-muted">
                  {hour.isClosed ? 'Closed' : `${hour.openTime} - ${hour.closeTime}`}
                </span>
import type { PlaceHourInput } from '@campusquest/shared';
import { useRef, type Ref } from 'react';
import canteen from '../../../../../assets/sprites/night-canteen.png';
import cart from '../../../../../assets/sprites/jhalwa-juice-cart.png';
import sign from '../../../../../assets/sprites/campus-signpost.png';
import cat from '../../../../../assets/sprites/campus-cat.png';
import scroll from '../../../../../assets/sprites/quest-scroll.png';
import PixelIcon from '../../components/PixelIcon';
import {
  days,
  formatTime,
  formatPriceRange,
  sampleTimeLabel,
  type Place,
} from '../../lib/mockPlaces';
import { PlaceBadges } from './PlaceCard';

function timeRange(row: PlaceHourInput | undefined) {
  if (!row) return 'Not listed';
  if (row.isClosed) return 'Closed';
  if (row.openTime === '00:00' && row.closeTime === '23:59') return '24 hours';
  const hours = `${formatTime(row.openTime)} – ${formatTime(row.closeTime)}`;
  return row.crossesMidnight ? `${hours} (+1 day)` : hours;
}

function OpeningHours({ hours }: { hours: PlaceHourInput[] }) {
  const grouped = new Map<string, string[]>();
  days.forEach((day, index) => {
    const range = timeRange(hours.find((row) => row.dayOfWeek === index));
    grouped.set(range, [...(grouped.get(range) ?? []), day]);
  });
  return (
    <dl className="space-y-1 text-sm sm:text-base">
      {Array.from(grouped, ([range, names]) => (
        <div key={range} className="flex flex-wrap justify-between gap-x-3">
          <dt className="text-muted">{names.length === 7 ? 'Daily' : names.join(', ')}</dt>
          <dd className="font-semibold">{range}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlaceHeader({ place }: { place: Place }) {
  const foodStall = place.zone === 'Jhalwa' ? cart : canteen;
  const landmark = place.category === 'food' ? foodStall : sign;
  return (
    <div className="place-scene sprite relative flex shrink-0 items-end border-b-[3px] border-pixel px-4 pb-1.5">
      <img className="h-3/4 max-h-24" alt="" src={landmark} />
      <img className="h-1/3 max-h-10" alt="" src={cat} />
      <form method="dialog" className="absolute top-3 right-3">
        <button
          type="submit"
          aria-label="Close place details"
          className="place-close grid size-11 cursor-pointer place-items-center border-2"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 12 12" fill="currentColor">
            <path d="M0 0h3v2h2v2h2V2h2V0h3v3h-2v2H8v2h2v2h2v3H9v-2H7V8H5v2H3v2H0V9h2V7h2V5H2V3H0z" />
          </svg>
        </button>
      </form>
    </div>
  );
}

function PlaceDetails({ place }: { place: Place }) {
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PlaceBadges place={place} />
          <strong>{formatPriceRange(place)}</strong>
        </div>
        <h2 id="place-title" className="my-2 font-body text-2xl leading-tight font-bold">
          {place.name}
        </h2>
        <p className="flex items-start gap-1.5 text-sm font-medium text-muted [&_svg]:w-4 [&_svg]:shrink-0">
          <PixelIcon name="pin" />
          {place.address}
        </p>
        <p className="mt-3 text-sm sm:text-base">{place.description}</p>
      </div>
      <section>
        <h3>
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 16 16"
            fill="currentColor"
            fillRule="evenodd"
          >
            <path d="M4 0h8v2h2v2h2v8h-2v2h-2v2H4v-2H2v-2H0V4h2V2h2zM4 4H2v8h2v2h8v-2h2V4h-2V2H4zM7 4h2v4h3v2H7z" />
          </svg>
          Hours
          <span className="ml-auto font-body text-xs font-medium text-muted">
            {sampleTimeLabel}
          </span>
        </h3>
        <OpeningHours hours={place.hours} />
      </section>
      {place.items.length > 0 && (
        <section>
          <h3>
            <PixelIcon name="eats" />
            {place.category === 'food' ? 'Menu' : 'Items'}
          </h3>
          <ul className="space-y-2 text-sm sm:text-base">
            {place.items.map((item) => (
              <li key={item.id} className="flex items-baseline gap-2">
                <span>{item.name}</span>
                <span className="flex-1 border-b-2 border-dotted border-pixel/30" />
                <strong>₹{item.priceInr}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-5">
          <h3 className="text-ink">Menu Highlights</h3>
          {place.items.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No menu items listed yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-pixel/10">
              {place.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <div className="min-w-0">
                    <span className="font-medium text-ink">{item.name}</span>
                    {item.isPopular && (
                      <span className="ml-2 text-xs text-gold-xp">★ Popular</span>
                    )}
                  </div>
                  <span className="shrink-0 font-medium text-ink">Rs. {item.priceInr}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-5 border-2 border-dashed border-pixel/40 bg-surface p-4">
          <h3 className="text-ink">Campus Lore</h3>
          <p className="mt-1 text-sm text-muted">
            Know a secret menu hack or late-night story about this spot? Share it with Jhalwa
            explorers.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <RetroButton variant="primary">Add Lore</RetroButton>
            <RetroButton>Add Photo</RetroButton>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap gap-2 border-t-2 border-pixel/20 pt-4">
          <RetroButton variant="success">Show on Map</RetroButton>
          <RetroButton variant="warning">Visit in Game</RetroButton>
        </div>
      </aside>
    </div>
      )}
      <section>
        <h3>
          <img className="sprite w-6" src={scroll} alt="" /> Campus Lore
        </h3>
        <p className="text-sm text-muted">Stories and photos coming soon.</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <button type="button" disabled>
            + Add Lore
          </button>
          <button type="button" disabled>
            + Add Photo
          </button>
        </div>
      </section>
    </>
  );
}

interface SheetProps {
  ref?: Ref<HTMLDialogElement>;
  place: Place | null;
}

export default function PlaceDetailSheet({ ref, place }: SheetProps) {
  const content = useRef<HTMLDivElement>(null);

  return (
    <dialog
      ref={ref}
      className="place-sheet fixed m-0 max-h-none max-w-none overflow-hidden border-pixel bg-card text-ink"
      aria-labelledby="place-title"
      onToggle={(event) => {
        if (event.currentTarget.open) content.current?.scrollTo(0, 0);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      {place && (
        <div
          className="place-panel flex h-full flex-col wrap-anywhere"
          data-place-category={place.category}
        >
          <PlaceHeader place={place} />
          <div
            ref={content}
            role="region"
            aria-label="Place information"
            className="place-info flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6"
            tabIndex={0}
          >
            <PlaceDetails place={place} />
          </div>
          <footer className="place-actions grid grid-cols-2 gap-3 border-t-2 border-pixel bg-surface p-3 sm:p-4">
            <button type="button" disabled>
              <PixelIcon name="map" />
              Show on Map
            </button>
            <button type="button" disabled>
              <PixelIcon name="explore" />
              Visit in Game
            </button>
          </footer>
        </div>
      )}
    </dialog>
  );
}
