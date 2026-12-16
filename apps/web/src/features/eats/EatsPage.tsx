import { useEffect, useMemo, useState } from 'react';
import { mockPlaces, placeCategories, type Place } from '../../lib/mockPlaces';
import CampusBanner from '../../components/CampusBanner';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';
import maggi from '../../../../../assets/sprites/maggi-bowl.png';

export default function EatsPage() {
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  const visiblePlaces = useMemo(() => {
    const query = search.trim().toLowerCase();
    return mockPlaces.filter((place) => {
      const matchesCategory = activeCategory === 'all' || place.category === activeCategory;
      const matchesSearch = !query || [place.name, place.description, place.zone, place.address]
        .some((value) => value.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  useEffect(() => {
    if (!selectedPlace) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedPlace(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPlace]);

  return (
    <section className="space-y-6">
      <CampusBanner icon={maggi} title="Campus & Jhalwa Eats">
        From late-night Maggi runs to chai breaks and everyday campus essentials — find your next stop.
      </CampusBanner>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">The campus directory</p>
          <h2 className="mt-2 text-lg text-ink sm:text-xl">Find your next stop</h2>
          <p className="mt-2 text-sm text-muted">{visiblePlaces.length} places around IIITA & Jhalwa</p>
        </div>
        <label className="w-full sm:max-w-xs">
          <span className="mb-1 block text-xs font-bold text-ink">Search places</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Try chai, hostel, pharmacy…"
            className="min-h-11 w-full border-2 border-pixel bg-card px-3 py-2 text-sm text-ink placeholder:text-muted"
          />
        </label>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Filter places by category">
        {placeCategories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => setActiveCategory(category.id)}
            aria-pressed={activeCategory === category.id}
            className={`shrink-0 border-2 border-pixel px-3 py-2 text-xs font-bold transition-colors ${activeCategory === category.id ? 'bg-sunlight text-ink shadow-[3px_3px_var(--pixel)]' : 'bg-card text-ink hover:bg-surface'}`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {visiblePlaces.length > 0 ? (
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visiblePlaces.map((place) => (
            <PlaceCard key={place.id} place={place} onSelect={setSelectedPlace} />
          ))}
        </div>
      ) : (
        <div className="border-2 border-dashed border-shadow bg-card p-8 text-center">
          <p className="text-sm font-bold text-ink">No places found</p>
          <p className="mt-2 text-sm text-muted">Try another search or category.</p>
          <button type="button" className="retro-button mt-3" onClick={() => { setSearch(''); setActiveCategory('all'); }}>Clear filters</button>
        </div>
      )}

      {selectedPlace && <PlaceDetailSheet place={selectedPlace} onClose={() => setSelectedPlace(null)} />}
    </section>
  );
}
