import { useEffect, useRef, type KeyboardEvent } from 'react';
import { getPlacePriceRange, WEEK_DAYS, type Place } from '../../lib/mockPlaces';

interface PlaceDetailSheetProps {
  place: Place;
  onClose: () => void;
}

export default function PlaceDetailSheet({ place, onClose }: PlaceDetailSheetProps) {
  const price = getPlacePriceRange(place);
  const hoursByDay = new Map(place.hours.map((hour) => [hour.dayOfWeek, hour]));
  const mondayFirstDays = [1, 2, 3, 4, 5, 6, 0];
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    closeButtonRef.current?.focus();

    return () => {
      previouslyFocused?.focus();
    };
  }, []);

  const keepFocusInside = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch" onClick={onClose}>
      <button
        type="button"
        className="absolute inset-0 h-full w-full cursor-default bg-ink/65"
        aria-label="Close place details"
        onClick={onClose}
      />
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-sheet-title"
        onKeyDown={keepFocusInside}
        className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-xl border-t-4 border-pixel bg-surface shadow-2xl sm:h-full sm:max-h-none sm:max-w-xl sm:rounded-none sm:border-l-4 sm:border-t-0"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b-4 border-pixel bg-card p-5 sm:p-6">
          <div className="min-w-0">
            <span className="badge text-gold-xp">{place.category}</span>
            <h2 id="place-sheet-title" className="mt-3 text-base leading-relaxed text-ink sm:text-lg">{place.name}</h2>
            <p className="mt-2 text-sm text-muted">{place.zone}</p>
          </div>
          <button ref={closeButtonRef} type="button" className="retro-button shrink-0" onClick={onClose} aria-label="Close details">✕</button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {place.imageUrl && (
            <img src={place.imageUrl} alt={place.imageAlt ?? ''} className="max-h-56 w-full rounded-sm border-2 border-pixel object-cover" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`badge ${place.isOpen ? 'text-open-green' : 'text-closed-red'}`}>{place.isOpen ? '● Open' : '● Closed'}</span>
              {place.isLateNight && <span className="badge text-gold-xp">Late night</span>}
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">{place.description}</p>
            <p className="mt-3 text-sm font-semibold text-ink">⌖ {place.address}</p>
          </div>

          <section aria-labelledby="place-hours-heading">
            <h3 id="place-hours-heading" className="section-title !my-0">Opening hours</h3>
            <div className="mt-3 divide-y-2 divide-dashed divide-[var(--shadow)] border-y-2 border-[var(--shadow)]">
              {mondayFirstDays.map((dayOfWeek) => {
                const hour = hoursByDay.get(dayOfWeek);
                return (
                  <div key={dayOfWeek} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="text-ink">{WEEK_DAYS[dayOfWeek]}</span>
                    <span className="text-right text-muted">{!hour ? 'Not listed' : hour.isClosed ? 'Closed' : `${hour.openTime} – ${hour.closeTime}${hour.crossesMidnight ? ' (+1 day)' : ''}`}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="place-menu-heading">
            <div className="flex items-center justify-between gap-3">
              <h3 id="place-menu-heading" className="section-title !my-0">Menu & prices</h3>
              {price && <span className="text-xs font-bold text-muted">Rs. {price.min}–{price.max}</span>}
            </div>
            {place.items.length > 0 ? (
              <ul className="mt-3 divide-y-2 divide-dashed divide-[var(--shadow)] border-y-2 border-[var(--shadow)]">
                {place.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{item.name}</p>
                      <p className="mt-1 text-xs text-muted">{item.category ?? 'Other'}{item.isVeg ? ' · Veg' : ''}{item.isPopular ? ' · Popular' : ''}</p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-ink">Rs. {item.priceInr}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 border-2 border-dashed border-[var(--shadow)] p-4 text-sm text-muted">No menu items listed for this place.</p>
            )}
          </section>

          <section aria-labelledby="place-lore-heading">
            <h3 id="place-lore-heading" className="section-title !my-0">Campus lore</h3>
            <p className="mt-3 text-sm text-muted">Know a story or have a photo from this spot? Help other students discover it.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="retro-button" disabled title="Coming soon">＋ Add lore</button>
              <button type="button" className="retro-button" disabled title="Coming soon">＋ Add photo</button>
            </div>
          </section>
        </div>

        <footer className="flex flex-wrap gap-2 border-t-4 border-pixel bg-card p-4">
          <button type="button" className="retro-button flex-1" disabled title="Coming soon">Show on map</button>
          <button type="button" className="retro-button is-primary flex-1" disabled title="Coming soon">Visit in game</button>
        </footer>
      </section>
    </div>
  );
}
