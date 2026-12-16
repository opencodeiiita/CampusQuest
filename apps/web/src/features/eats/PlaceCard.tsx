import { getPlacePriceRange, type Place } from '../../lib/mockPlaces';

interface PlaceCardProps {
  place: Place;
  onSelect: (place: Place) => void;
}

export default function PlaceCard({ place, onSelect }: PlaceCardProps) {
  const price = getPlacePriceRange(place);

  return (
    <button
      type="button"
      onClick={() => onSelect(place)}
      className="group flex min-w-0 w-full flex-col gap-3 border-2 border-pixel bg-card p-4 text-left shadow-[4px_4px_var(--shadow)] transition-transform hover:-translate-y-1 hover:shadow-[6px_6px_var(--shadow)] focus-visible:outline-4 focus-visible:outline-offset-4"
      aria-label={`View details for ${place.name}`}
    >
      {place.imageUrl && (
        <img src={place.imageUrl} alt={place.imageAlt ?? ''} loading="lazy" className="h-40 w-full rounded-sm border-2 border-pixel object-cover" />
      )}
      <div className="flex items-start justify-between gap-3">
        <span className="badge text-gold-xp">{place.category}</span>
        <span className={`badge ${place.isOpen ? 'text-open-green' : 'text-closed-red'}`}>
          <span aria-hidden="true">{place.isOpen ? '●' : '●'}</span> {place.isOpen ? 'Open' : 'Closed'}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-sm leading-relaxed text-ink sm:text-base">{place.name}</h3>
        <p className="line-clamp-2 text-sm text-muted">{place.description}</p>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-shadow pt-3 text-xs">
        <span className="font-semibold text-ink">
          {price ? price.min === price.max ? `Rs. ${price.min}` : `Rs. ${price.min} – Rs. ${price.max}` : 'No cost'}
        </span>
        <span className="text-muted">{place.zone}</span>
      </div>
      <span className="text-xs font-bold text-ink group-hover:underline">View place details ↗</span>
    </button>
  );
}
