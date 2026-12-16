import RetroCard from '../../components/RetroCard';
import {
  PLACE_CATEGORY_LABELS,
  formatPriceRange,
  getPlaceOpenStatus,
  type Place,
} from '../../lib/mockPlaces';
import { getPlaceSprite } from './placeSprites';

interface PlaceCardProps {
  place: Place;
  isSelected?: boolean;
  onSelect: (place: Place, triggerEl: HTMLButtonElement | null) => void;
}

export default function PlaceCard({ place, isSelected = false, onSelect }: PlaceCardProps) {
  const openStatus = getPlaceOpenStatus(place.hours);
  const priceRange = formatPriceRange(place);
  const sprite = getPlaceSprite(place.slug, place.category);
  const popularItems = place.items.filter((item) => item.isAvailable).slice(0, 2);

  return (
    <RetroCard
      as="article"
      variant={isSelected ? 'primary' : 'default'}
      className="group p-0 transition-shadow hover:shadow-[4px_4px_var(--ink)]"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isSelected}
        onClick={(e) => onSelect(place, e.currentTarget)}
        className="flex h-full w-full cursor-pointer flex-col justify-between gap-4 p-4 text-left sm:p-5"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="shrink-0 border-2 border-pixel bg-surface p-1.5">
                <img className="sprite h-10 w-10 sm:h-11 sm:w-11" src={sprite} alt="" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs leading-relaxed text-ink sm:text-[13px]">{place.name}</h3>
                <p className="mt-1 text-xs font-medium text-muted">{place.zone}</p>
              </div>
            </div>

            <span
              className={`badge shrink-0 ${
                openStatus.isOpen ? 'text-open-green' : 'text-closed-red'
              }`}
              title={openStatus.detail}
            >
              {openStatus.label}
            </span>
          </div>

          {place.description && (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted">{place.description}</p>
          )}

          {popularItems.length > 0 && (
            <p className="text-xs font-medium text-ink">
              Top picks:{' '}
              <span className="text-muted">
                {popularItems.map((item) => `${item.name} (Rs. ${item.priceInr})`).join(' · ')}
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[var(--shadow)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge text-ink">{PLACE_CATEGORY_LABELS[place.category]}</span>
            <span className="text-xs font-bold text-ink">{priceRange}</span>
            {place.isLateNight && (
              <span className="font-pixel text-[9px] text-gold-xp uppercase">Late Night</span>
            )}
          </div>

          <span className="font-pixel text-[9px] text-muted uppercase transition-colors group-hover:text-ink">
            Details &rarr;
          </span>
        </div>
      </button>
    </RetroCard>
  );
}
