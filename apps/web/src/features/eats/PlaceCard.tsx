import {
  CATEGORY_LABELS,
  formatPlacePriceRange,
  isPlaceOpenAt,
  type Place,
} from '../../lib/mockPlaces';
import RetroCard from '../../components/RetroCard';

export interface PlaceCardProps {
  place: Place;
  onSelect: (place: Place) => void;
}

export default function PlaceCard({ place, onSelect }: PlaceCardProps) {
  const isOpen = isPlaceOpenAt(place);
  const priceLabel = formatPlacePriceRange(place);
  const itemCount = place.place_items.length;

  return (
    <RetroCard
      as="article"
      className="p-0 transition-transform duration-150 hover:-translate-y-0.5"
    >
      <button
        type="button"
        onClick={() => onSelect(place)}
        aria-label={`Open details for ${place.name}`}
        className="flex h-full w-full cursor-pointer flex-col justify-between gap-4 p-4 text-left sm:p-5"
      >
        <div>
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <img className="sprite h-11 w-11 shrink-0 object-contain" src={place.sprite} alt="" />
              <span className="badge text-ink">{CATEGORY_LABELS[place.category]}</span>
            </div>

            <span className={`badge shrink-0 ${isOpen ? 'text-open-green' : 'text-closed-red'}`}>
              {isOpen ? 'Open' : 'Closed'}
            </span>
          </div>

          <h3 className="text-xs leading-relaxed sm:text-sm">{place.name}</h3>
          <p className="mt-1.5 text-sm leading-snug text-muted">{place.description}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[var(--shadow)] pt-3 text-xs">
          <span className="font-bold text-ink">{priceLabel}</span>
          <span className="text-muted">
            {place.zone}
            {place.isLateNight ? ' · Late Night' : ''}
            {itemCount > 0 ? ` · ${itemCount} items` : ''}
          </span>
        </div>
      </button>
    </RetroCard>
  );
}
