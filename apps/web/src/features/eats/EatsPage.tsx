import { useMemo, useState } from 'react';
import { PLACE_CATEGORIES, type PlaceCategory } from '@campusquest/shared';
import maggi from '../../../../../assets/sprites/maggi-bowl.png';
import CampusBanner from '../../components/CampusBanner';
import RetroButton from '../../components/RetroButton';
import { CATEGORY_LABELS, mockPlaces, type Place } from '../../lib/mockPlaces';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';

type FilterCategory = 'all' | PlaceCategory;

export default function EatsPage() {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('all');
  const [lateNightOnly, setLateNightOnly] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);

  const filteredPlaces = useMemo(
    () =>
      mockPlaces.filter((place) => {
        if (selectedCategory !== 'all' && place.category !== selectedCategory) {
          return false;
        }
        if (lateNightOnly && !place.isLateNight) {
          return false;
        }
        return true;
      }),
    [selectedCategory, lateNightOnly],
  );

  return (
    <section>
      <CampusBanner icon={maggi} title="Campus & Jhalwa Eats">
        Grab a quick samosa between lectures, check late-night canteens, or inspect daily hours
        around Jhalwa.
      </CampusBanner>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter places by category" className="flex flex-wrap gap-1.5">
          <RetroButton
            variant={selectedCategory === 'all' ? 'primary' : 'default'}
            aria-pressed={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className="text-[10px]"
          >
            All ({mockPlaces.length})
          </RetroButton>
          {PLACE_CATEGORIES.map((category) => (
            <RetroButton
              key={category}
              variant={selectedCategory === category ? 'primary' : 'default'}
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className="text-[10px]"
            >
              {CATEGORY_LABELS[category]}
            </RetroButton>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <RetroButton
            variant={lateNightOnly ? 'warning' : 'default'}
            aria-pressed={lateNightOnly}
            onClick={() => setLateNightOnly((prev) => !prev)}
            className="text-[10px]"
          >
            Late Night Only
          </RetroButton>
          <span className="text-xs font-bold text-muted">{filteredPlaces.length} spots</span>
        </div>
      </div>

      {filteredPlaces.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlaces.map((place) => (
            <PlaceCard key={place.id} place={place} onSelect={setSelectedPlace} />
          ))}
        </div>
      ) : (
        <p className="retro-card text-sm text-muted">
          No spots match the current filters. Try clearing &ldquo;Late Night Only&rdquo; or
          switching to All categories.
        </p>
      )}

      <PlaceDetailSheet place={selectedPlace} onClose={() => setSelectedPlace(null)} />
    </section>
  );
}
