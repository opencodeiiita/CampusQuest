import { useEffect, useRef } from 'react';
import RetroButton from '../../components/RetroButton';
import { DAY_NAMES, formatPriceRange, type Place } from '../../lib/mockPlaces';

interface PlaceDetailSheetProps {
  place: Place;
  icon: string;
  isOpen: boolean;
  onClose: () => void;
}

// Monday first, the way a weekly timetable reads.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function PlaceDetailSheet({ place, icon, isOpen, onClose }: PlaceDetailSheetProps) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      // Keep Tab inside the sheet while it is open.
      if (event.key !== 'Tab' || !sheet.current) return;
      const focusable = sheet.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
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
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      previousFocus?.focus();
    };
  }, [onClose]);

  const titleId = `place-sheet-${place.slug}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="eats-sheet-backdrop absolute inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="eats-sheet relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-card"
      >
        <header className="sticky top-0 flex items-start gap-3 border-b-[3px] border-pixel bg-card p-4">
          <img className="sprite w-12 shrink-0" src={icon} alt="" />
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-xs sm:text-sm">
              {place.name}
            </h2>
            <p className="mt-2 flex flex-wrap gap-2 text-sm">
              <span className="badge capitalize">{place.category}</span>
              <span className={`badge ${isOpen ? 'text-open-green' : 'text-closed-red'}`}>
                {isOpen ? 'Open now' : 'Closed'}
              </span>
            </p>
          </div>
          <RetroButton ref={closeButton} onClick={onClose} aria-label="Close details">
            X
          </RetroButton>
        </header>

        <div className="flex flex-col gap-6 p-4">
          {place.description && <p>{place.description}</p>}

          <section>
            <h3 className="mb-2">Where</h3>
            <p className="font-medium">{place.address ?? place.zone}</p>
            <p className="text-sm text-muted">Landmark: {place.zone}</p>
          </section>

          <section>
            <h3 className="mb-2">Hours</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {WEEK_ORDER.map((day) => {
                const hour = place.hours.find((h) => h.dayOfWeek === day);
                return (
                  <div key={day} className="contents">
                    <dt className="text-muted">{DAY_NAMES[day]}</dt>
                    <dd>
                      {!hour || hour.isClosed
                        ? 'Closed'
                        : `${hour.openTime} - ${hour.closeTime}${hour.crossesMidnight ? ' (next day)' : ''}`}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section>
            <h3 className="mb-2">Menu</h3>
            {place.items.length === 0 ? (
              <p className="text-sm text-muted">No menu yet. {formatPriceRange(place)}.</p>
            ) : (
              <ul className="divide-y-2 divide-dashed divide-[var(--shadow)]">
                {place.items.map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-3 py-2">
                    <span>
                      {item.name}
                      {item.isPopular && <span className="ml-2 text-xs text-gold-xp">Popular</span>}
                    </span>
                    <span className="shrink-0 font-semibold">Rs. {item.priceInr}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3 className="mb-2">Campus Lore</h3>
            <p className="text-sm text-muted">No stories yet. Be the first to add one.</p>
            <div className="mt-2 flex flex-wrap">
              <RetroButton variant="disabled" title="Coming soon">
                Add Lore
              </RetroButton>
              <RetroButton variant="disabled" title="Coming soon">
                Add Photo
              </RetroButton>
            </div>
          </section>

          <div className="flex flex-wrap border-t-[3px] border-pixel pt-4">
            <RetroButton variant="disabled" title="Coming soon">
              Show on Map
            </RetroButton>
            <RetroButton variant="disabled" title="Coming soon">
              Visit in Game
            </RetroButton>
          </div>
        </div>
      </aside>
    </div>
  );
}
