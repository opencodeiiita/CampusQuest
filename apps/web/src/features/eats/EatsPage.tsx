import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import cart from '../../../../../assets/sprites/jhalwa-juice-cart.png';
import cat from '../../../../../assets/sprites/campus-cat.png';
import RetroCard from '../../components/RetroCard';
import EmptyStateCard from '../../components/ui/EmptyStateCard';
import { mockPlaces, sampleTimeLabel, type Place } from '../../lib/mockPlaces';
import FilterBar from './FilterBar';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';
import { filterPlaces, getFilterTargetDate, usePlaceFilters } from './usePlaceFilters';
import './eats.css';

export default function EatsPage() {
  const {
    filters,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    clearFilters,
    isFiltered,
    activeCount,
  } = usePlaceFilters();
  const [selected, setSelected] = useState<Place | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);

  const results = useMemo(() => filterPlaces(mockPlaces, filters), [filters]);
  const referenceTime = useMemo(() => getFilterTargetDate(filters.time), [filters.time]);

  function showPlace(place: Place) {
    // Give the native dialog its accessible name before it receives focus.
    flushSync(() => setSelected(place));
    sheet.current?.showModal();
  }

  return (
    <section aria-labelledby="eats-title">
      <RetroCard className="eats-banner relative flex items-center overflow-hidden">
        <div className="relative">
          <h2 id="eats-title" className="text-base sm:text-xl lg:text-2xl">
            Campus &amp; Jhalwa Eats
          </h2>
          <p className="mt-2 hidden font-medium md:block lg:text-lg">
            Find a bite, a study spot or everyday essentials.
          </p>
        </div>
        <img className="sprite eats-cart" src={cart} alt="" />
        <img className="sprite eats-cat" src={cat} alt="" />
      </RetroCard>

      <FilterBar
        filters={filters}
        isFiltered={isFiltered}
        activeCount={activeCount}
        onQueryChange={setQuery}
        onCategoryChange={setCategory}
        onMaxPriceChange={setMaxPrice}
        onMinRatingChange={setMinRating}
        onTimeChange={setTime}
        onClear={clearFilters}
        searchInputRef={searchInput}
      />
      <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="font-bold">
          {results.length} {results.length === 1 ? 'place' : 'places'}
        </p>
        <p className="text-xs font-medium text-muted sm:text-sm">{sampleTimeLabel}</p>
      </div>
      {results.length ? (
        <ul className="grid gap-4 md:grid-cols-2 lg:gap-5">
          {results.map((place) => (
            <li key={place.slug}>
              <PlaceCard
                place={place}
                referenceTime={referenceTime}
                onSelect={() => showPlace(place)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyStateCard
          view="eats"
          actionLabel="Clear search and filters"
          onAction={() => {
            clearFilters();
            searchInput.current?.focus();
          }}
        />
      )}
      <PlaceDetailSheet ref={sheet} place={selected} />
    </section>
  );
}
