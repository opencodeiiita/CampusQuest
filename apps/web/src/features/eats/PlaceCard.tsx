import RetroCard from '../../components/RetroCard';
import { formatPriceRange, type Place } from '../../lib/mockPlaces';

interface PlaceCardProps {
  place: Place;
  icon: string;
  isOpen: boolean;
  onOpen: (place: Place) => void;
}

export default function PlaceCard({ place, icon, isOpen, onOpen }: PlaceCardProps) {
  return (
    <RetroCard as="article" className="h-full">
      <button
        type="button"
        className="flex h-full w-full cursor-pointer flex-col gap-3 text-left"
        onClick={() => onOpen(place)}
        aria-haspopup="dialog"
      >
        <span className="flex items-start justify-between gap-3">
          <img className="sprite w-12 shrink-0" src={icon} alt="" />
          <span className={`badge ${isOpen ? 'text-open-green' : 'text-closed-red'}`}>
            {isOpen ? 'Open now' : 'Closed'}
          </span>
        </span>
        <h3>{place.name}</h3>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span className="badge capitalize">{place.category}</span>
          <span className="font-semibold">{formatPriceRange(place)}</span>
        </span>
        <span className="text-sm text-muted">{place.zone}</span>
      </button>
    </RetroCard>
  );
}
