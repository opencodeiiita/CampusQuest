import { useEffect, useRef, useState } from 'react';
import PixelIcon from '../../components/PixelIcon';
import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';
import {
  buildWeeklySchedule,
  CATEGORY_LABELS,
  formatPlacePriceRange,
  isPlaceOpenAt,
  type Place,
} from '../../lib/mockPlaces';

export interface PlaceDetailSheetProps {
  place: Place | null;
  onClose: () => void;
}

export default function PlaceDetailSheet({ place, onClose }: PlaceDetailSheetProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    setStatusNotice(null);
  }, [place?.id]);

  useEffect(() => {
    if (!place || typeof window === 'undefined') {
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [place, onClose]);

  if (!place) {
    return null;
  }

  const isOpen = isPlaceOpenAt(place);
  const priceLabel = formatPlacePriceRange(place);
  const weeklyHours = buildWeeklySchedule(place.place_hours);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        role="presentation"
        aria-hidden="true"
        data-testid="sheet-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-detail-title"
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l-4 border-pixel bg-card text-ink shadow-[-8px_0_var(--shadow)]"
      >
        <div className="flex items-start justify-between gap-3 border-b-4 border-pixel bg-sky p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              className="sprite h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
              src={place.sprite}
              alt=""
            />
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span className="badge bg-card text-ink">{CATEGORY_LABELS[place.category]}</span>
                <span className={`badge bg-card ${isOpen ? 'text-open-green' : 'text-closed-red'}`}>
                  {isOpen ? 'Open Now' : 'Closed'}
                </span>
              </div>
              <h2 id="place-detail-title" className="text-xs leading-snug sm:text-sm">
                {place.name}
              </h2>
            </div>
          </div>

          <RetroButton
            ref={closeButtonRef}
            aria-label="Close detail sheet"
            onClick={onClose}
            className="shrink-0 px-3 py-1 text-xs"
          >
            X
          </RetroButton>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          <section>
            <p className="text-sm leading-relaxed">{place.description}</p>
            <div className="mt-3 grid gap-2 border-2 border-dashed border-[var(--shadow)] bg-surface p-3 text-xs sm:grid-cols-2">
              <div>
                <span className="block font-bold text-muted uppercase">Location & Landmark</span>
                <span className="mt-0.5 block font-medium">
                  {place.address} ({place.landmark})
                </span>
              </div>
              <div>
                <span className="block font-bold text-muted uppercase">Price Range</span>
                <span className="mt-0.5 block font-bold text-ink">{priceLabel}</span>
              </div>
            </div>
          </section>

          <section aria-labelledby="hours-heading">
            <h3 id="hours-heading" className="mb-2 text-xs">
              Daily Hours
            </h3>
            <ul className="divide-y divide-[var(--shadow)] border-2 border-pixel bg-surface text-xs">
              {weeklyHours.map((row) => (
                <li
                  key={row.dayOfWeek}
                  className={`flex items-center justify-between gap-2 px-3 py-2 ${
                    row.isToday ? 'bg-card font-bold' : ''
                  }`}
                >
                  <span>
                    {row.dayLabel}
                    {row.isToday ? ' (Today)' : ''}
                  </span>
                  <span className={row.isOpenDay ? 'text-open-green' : 'text-muted'}>
                    {row.hoursLabel}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="menu-heading">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 id="menu-heading" className="text-xs">
                Menu &amp; Popular Items
              </h3>
              <span className="text-xs text-muted">{place.place_items.length} listed</span>
            </div>

            {place.place_items.length > 0 ? (
              <ul className="space-y-2">
                {place.place_items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 border-2 border-pixel bg-surface px-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-medium">{item.name}</span>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className={item.isVeg ? 'text-open-green' : 'text-closed-red'}>
                          {item.isVeg ? 'VEG' : 'NON-VEG'}
                        </span>
                        {item.category && <span>· {item.category}</span>}
                        {item.isPopular && (
                          <span className="font-bold text-gold-xp">★ Popular</span>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-bold">Rs. {item.priceInr}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-2 border-dashed border-[var(--shadow)] bg-surface p-3 text-xs text-muted">
                Open campus spot — no paid food items listed.
              </p>
            )}
          </section>

          <section aria-labelledby="lore-heading">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 id="lore-heading" className="text-xs">
                Campus Lore
              </h3>
              <div className="flex flex-wrap gap-1">
                <RetroButton
                  onClick={() =>
                    setStatusNotice(
                      `Add Lore for "${place.name}" unlocks once Week 2 API mutations are wired.`,
                    )
                  }
                  className="text-[10px]"
                >
                  Add Lore
                </RetroButton>
                <RetroButton
                  onClick={() =>
                    setStatusNotice(
                      `Photo upload for "${place.name}" unlocks once Week 2 media upload is wired.`,
                    )
                  }
                  className="text-[10px]"
                >
                  Add Photo
                </RetroButton>
              </div>
            </div>

            {place.lores.length > 0 ? (
              <div className="space-y-2">
                {place.lores.map((lore) => (
                  <RetroCard key={lore.id} className="bg-surface p-3 shadow-none">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                      <span className="font-bold text-ink">{lore.title}</span>
                      <span>
                        {lore.author} · {lore.era}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed">{lore.excerpt}</p>
                  </RetroCard>
                ))}
              </div>
            ) : (
              <p className="border-2 border-dashed border-[var(--shadow)] bg-surface p-3 text-xs text-muted">
                No verified Campus Lore yet. Be the first IIITA explorer to share a story here!
              </p>
            )}
          </section>

          {statusNotice && (
            <div
              role="status"
              className="border-2 border-pixel bg-sky px-3 py-2 text-xs font-medium text-ink"
            >
              {statusNotice}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t-4 border-pixel bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4">
          <RetroButton
            variant="primary"
            className="flex-1"
            onClick={() =>
              setStatusNotice(
                `Map pin queued at (${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}) for Week 2 Leaflet view.`,
              )
            }
          >
            <PixelIcon name="pin" /> Show on Map
          </RetroButton>
          <RetroButton
            className="flex-1"
            onClick={() =>
              setStatusNotice(`Phaser campus overworld warp to ${place.zone} unlocks in Week 2.`)
            }
          >
            <PixelIcon name="map" /> Visit in Game
          </RetroButton>
        </footer>
      </aside>
    </div>
  );
}
