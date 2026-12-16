import { useEffect, useRef, useState } from 'react';
import PixelIcon from '../../components/PixelIcon';
import RetroButton from '../../components/RetroButton';
import {
  DAY_NAMES,
  PLACE_CATEGORY_LABELS,
  formatPriceRange,
  getIstClock,
  getPlaceOpenStatus,
  type Place,
} from '../../lib/mockPlaces';
import { getPlaceSprite } from './placeSprites';

interface PlaceDetailSheetProps {
  place: Place | null;
  onClose: () => void;
}

// Display week starting Monday (1..6, 0) for student readability.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export default function PlaceDetailSheet({ place, onClose }: PlaceDetailSheetProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    setActionNotice(null);
  }, [place?.id]);

  useEffect(() => {
    if (!place) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [place, onClose]);

  if (!place) return null;

  const openStatus = getPlaceOpenStatus(place.hours);
  const priceRange = formatPriceRange(place);
  const sprite = getPlaceSprite(place.slug, place.category);
  const todayIst = getIstClock().dayOfWeek;
  const lores = place.lores ?? [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        data-testid="detail-sheet-backdrop"
        onClick={onClose}
        className="sheet-backdrop fixed inset-0 bg-[#141729]/60 backdrop-blur-[1px]"
      />

      {/* Slide-over drawer (full-width sheet on 360px mobile, right drawer on sm+) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-sheet-title"
        className="sheet-panel relative z-10 flex h-full w-full max-w-lg flex-col border-pixel bg-card text-ink shadow-[-6px_0_0_var(--shadow)] sm:border-l-4"
      >
        {/* Sticky Header */}
        <header className="flex items-start justify-between gap-3 border-b-4 border-pixel bg-surface px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="shrink-0 border-2 border-pixel bg-card p-1.5">
              <img className="sprite h-11 w-11" src={sprite} alt="" />
            </div>
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="badge text-ink">{PLACE_CATEGORY_LABELS[place.category]}</span>
                <span
                  className={`badge ${openStatus.isOpen ? 'text-open-green' : 'text-closed-red'}`}
                >
                  {openStatus.label}
                </span>
                {place.isLateNight && (
                  <span className="font-pixel text-[9px] text-gold-xp uppercase">Late Night</span>
                )}
              </div>
              <h2 id="place-sheet-title" className="text-sm leading-relaxed text-ink sm:text-base">
                {place.name}
              </h2>
            </div>
          </div>

          <RetroButton
            ref={closeButtonRef}
            aria-label="Close detail sheet"
            onClick={onClose}
            className="m-0 shrink-0 px-3 py-1 text-base font-bold leading-none"
          >
            &#x2715;
          </RetroButton>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-6">
          {/* Status & Summary */}
          <section aria-label="Overview" className="space-y-1.5">
            {place.description && <p className="leading-relaxed text-ink">{place.description}</p>}
            <p className="text-xs font-bold text-muted">
              {openStatus.detail} &middot; {priceRange}
            </p>
          </section>

          {/* Location & Coordinates */}
          <section
            aria-label="Location"
            className="space-y-1 border-t-2 border-dashed border-[var(--shadow)] pt-3.5"
          >
            <h3 className="flex items-center gap-2 text-xs text-ink">
              <PixelIcon name="pin" /> Location &amp; Landmark
            </h3>
            <p className="font-medium text-ink">{place.address ?? place.zone}</p>
            <p className="text-xs text-muted">
              Zone: {place.zone} &middot; {place.latitude.toFixed(4)}&deg; N,{' '}
              {place.longitude.toFixed(4)}&deg; E
            </p>
          </section>

          {/* Daily Hours */}
          <section
            aria-label="Daily hours"
            className="space-y-2 border-t-2 border-dashed border-[var(--shadow)] pt-3.5"
          >
            <h3 className="text-xs text-ink">Daily Hours (IST)</h3>
            <dl className="divide-y divide-[var(--shadow)]/50 border-2 border-pixel bg-surface text-xs sm:text-sm">
              {WEEK_ORDER.map((day) => {
                const row = place.hours.find((h) => h.dayOfWeek === day);
                const isToday = day === todayIst;
                return (
                  <div
                    key={day}
                    className={`flex items-center justify-between gap-3 px-3 py-1.5 ${
                      isToday ? 'bg-[var(--sunlight)]/25 font-bold' : ''
                    }`}
                  >
                    <dt className="flex items-center gap-2 text-ink">
                      <span>{DAY_NAMES[day]}</span>
                      {isToday && (
                        <span className="font-pixel text-[8px] text-open-green uppercase">
                          Today
                        </span>
                      )}
                    </dt>
                    <dd className="text-right text-xs text-muted sm:text-sm">
                      {!row || row.isClosed ? (
                        <span className="text-closed-red">Closed</span>
                      ) : row.openTime === '00:00' && row.closeTime === '23:59' ? (
                        <span className="text-open-green">Open 24 Hours</span>
                      ) : (
                        <span>
                          {row.openTime} &ndash; {row.closeTime}
                          {row.crossesMidnight ? ' (+1d)' : ''}
                        </span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          {/* Menu / Essentials Items */}
          <section
            aria-label="Menu items"
            className="space-y-3 border-t-2 border-dashed border-[var(--shadow)] pt-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs text-ink">Menu &amp; Popular Picks</h3>
              {place.items.length > 0 && (
                <span className="text-xs font-medium text-muted">
                  {place.items.length} {place.items.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>

            {place.items.length === 0 ? (
              <p className="border-2 border-dashed border-[var(--shadow)] bg-surface p-3 text-sm text-muted">
                No menu items listed for this campus spot.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--shadow)]/50 border-2 border-pixel bg-surface">
                {place.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          aria-label={item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
                          title={item.isVeg ? 'Veg' : 'Non-veg'}
                          className={`inline-block h-2.5 w-2.5 shrink-0 border border-pixel ${
                            item.isVeg ? 'bg-open-green' : 'bg-closed-red'
                          }`}
                        />
                        <span className="font-medium text-ink">{item.name}</span>
                        {item.isPopular && (
                          <span className="font-pixel text-[8px] text-gold-xp uppercase">
                            Popular
                          </span>
                        )}
                      </div>
                      {item.category && (
                        <p className="mt-0.5 pl-4 text-xs capitalize text-muted">{item.category}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-bold text-ink">Rs. {item.priceInr}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Campus Lore Section */}
          <section
            aria-label="Campus lore"
            className="space-y-3 border-t-2 border-dashed border-[var(--shadow)] pt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs text-ink">Campus Lore</h3>
              <span className="text-xs font-medium text-muted">Student stories &amp; photos</span>
            </div>

            {lores.length > 0 ? (
              <ul className="space-y-2">
                {lores.map((lore) => (
                  <li key={lore.id} className="border-2 border-pixel bg-surface p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-ink">{lore.title}</p>
                      {lore.era && <span className="text-xs text-muted">{lore.era}</span>}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{lore.content}</p>
                    <p className="mt-2 text-xs font-medium text-gold-xp">
                      {lore.authorHandle} &middot; {lore.upvotes} upvotes
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-2 border-dashed border-[var(--shadow)] bg-surface p-3 text-sm text-muted">
                No campus lore yet. Be the first student to share a memory or survival tip here.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <RetroButton
                onClick={() =>
                  setActionNotice('Add Lore opens in Week 2 once community submissions go live.')
                }
              >
                Add Lore
              </RetroButton>
              <RetroButton
                onClick={() =>
                  setActionNotice('Add Photo opens in Week 2 with moderated image uploads.')
                }
              >
                Add Photo
              </RetroButton>
            </div>
          </section>
        </div>

        {/* Sticky Footer Actions */}
        <footer className="border-t-4 border-pixel bg-surface px-4 py-3 sm:px-6">
          {actionNotice && (
            <p
              role="status"
              className="mb-3 border-2 border-pixel bg-card px-3 py-2 text-xs font-medium text-ink"
            >
              {actionNotice}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <RetroButton
              variant="primary"
              className="m-0 w-full max-w-full"
              onClick={() =>
                setActionNotice(`Map pin preview for "${place.name}" connects in Week 2.`)
              }
            >
              <PixelIcon name="map" /> Show on Map
            </RetroButton>
            <RetroButton
              className="m-0 w-full max-w-full"
              onClick={() =>
                setActionNotice(`2D Phaser explorer spawn near ${place.zone} unlocks in Week 3.`)
              }
            >
              <PixelIcon name="explore" /> Visit in Game
            </RetroButton>
          </div>
        </footer>
      </aside>
    </div>
  );
}
