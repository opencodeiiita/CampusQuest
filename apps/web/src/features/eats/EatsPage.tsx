import { useCallback, useMemo, useRef, useState } from 'react';
import maggi from '../../../../../assets/sprites/maggi-bowl.png';
import CampusBanner from '../../components/CampusBanner';
import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';
import {
  PLACE_CATEGORY_LABELS,
  getPlaceOpenStatus,
  mockPlaces,
  type Place,
} from '../../lib/mockPlaces';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';

type FilterKey = 'all' | 'open' | 'late-night' | Place['category'];

const FILTER_OPTIONS: { id: FilterKey; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'food', label: PLACE_CATEGORY_LABELS.food },
  { id: 'open', label: 'Open Now' },
  { id: 'late-night', label: 'Late Night' },
  { id: 'essentials', label: PLACE_CATEGORY_LABELS.essentials },
  { id: 'study', label: PLACE_CATEGORY_LABELS.study },
  { id: 'hangout', label: PLACE_CATEGORY_LABELS.hangout },
  { id: 'campus', label: PLACE_CATEGORY_LABELS.campus },
];

export default function EatsPage() {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return mockPlaces.filter((place) => {
      if (activeFilter === 'open' && !getPlaceOpenStatus(place.hours).isOpen) {
        return false;
      }
      if (activeFilter === 'late-night' && !place.isLateNight) {
        return false;
      }
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'open' &&
        activeFilter !== 'late-night' &&
        place.category !== activeFilter
      ) {
        return false;
      }

      if (!normalizedQuery) return true;

      const haystack = [
        place.name,
        place.zone,
        place.address ?? '',
        place.description ?? '',
        ...place.items.map((item) => item.name),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [activeFilter, query]);

  const handleSelectPlace = useCallback((place: Place, triggerEl: HTMLButtonElement | null) => {
    lastTriggerRef.current = triggerEl;
    setSelectedPlace(place);
  }, []);

  const handleCloseSheet = useCallback(() => {
    setSelectedPlace(null);
    const trigger = lastTriggerRef.current;
    if (trigger) {
      requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const resetFilters = () => {
    setQuery('');
    setActiveFilter('all');
  };

  return (
    <section>
      <CampusBanner icon={maggi} title="Campus & Jhalwa Eats">
        Grab a quick samosa between lectures, hunt late-night Maggi, or check campus essentials.
      </CampusBanner>

      {/* Search & Filter Toolbar */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block min-w-0 flex-1 sm:max-w-md">
            <span className="sr-only">Search places, menu items, or zones</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search spots, chai, Maggi, Jhalwa..."
              className="w-full border-2 border-pixel bg-card px-3.5 py-2.5 text-sm font-medium text-ink placeholder:text-muted"
            />
          </label>

          <p className="text-xs font-bold text-muted uppercase">
            Showing {filteredPlaces.length} of {mockPlaces.length} spots
          </p>
        </div>

        <div role="group" aria-label="Filter places" className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(option.id)}
                className={`cursor-pointer border-2 px-3 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'border-[var(--on-sunlight)] bg-[var(--sunlight)] text-[var(--on-sunlight)] shadow-[2px_2px_var(--on-sunlight)]'
                    : 'border-pixel bg-card text-ink hover:bg-surface'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Places Grid or Empty State */}
      {filteredPlaces.length === 0 ? (
        <RetroCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3>No spots match your filter</h3>
            <p className="mt-1 text-sm text-muted">
              Try clearing your search query or switching back to all categories.
            </p>
          </div>
          <RetroButton variant="primary" onClick={resetFilters}>
            Reset filters
          </RetroButton>
        </RetroCard>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {filteredPlaces.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              isSelected={selectedPlace?.id === place.id}
              onSelect={handleSelectPlace}
            />
          ))}
        </div>
      )}

      <PlaceDetailSheet place={selectedPlace} onClose={handleCloseSheet} />
    </section>
  );
}
