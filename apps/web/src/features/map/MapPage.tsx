import type { Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import compass from '../../../../../assets/sprites/explorer-compass.png';
import CampusBanner from '../../components/CampusBanner';
import RetroCard from '../../components/RetroCard';
import EmptyStateCard from '../../components/ui/EmptyStateCard';
import { playSfx } from '../../lib/audio';
import { mockPlaces, type Place } from '../../lib/mockPlaces';
import FilterBar from '../eats/FilterBar';
import PlaceDetailSheet from '../eats/PlaceDetailSheet';
import { getTimeContextLabel, usePlaceFilters } from '../eats/usePlaceFilters';
import '../eats/eats.css';
import CategoryMarker from './CategoryMarker';
import {
  CAMPUS_VIEW,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  QUICK_JUMP_TARGETS,
  getMappablePlaces,
  type MapViewTarget,
} from './mapHelpers';
import './map.css';

const PlaceMarker = memo(CategoryMarker);

export interface MapPageProps {
  onFindFood?: () => void;
}

export default function MapPage(_props: MapPageProps) {
  const [selected, setSelected] = useState<Place | null>(null);
  const [activeJump, setActiveJump] = useState<MapViewTarget['id']>(CAMPUS_VIEW.id);
  const mapRef = useRef<LeafletMap | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);

  const mappablePlaces = useMemo(() => getMappablePlaces(mockPlaces), []);
  const {
    filters,
    filteredPlaces,
    filterTime,
    activeFilterCount,
    searchInputRef,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    clearFilters,
  } = usePlaceFilters(mappablePlaces);

  const isEmpty = filteredPlaces.length === 0;

  const showPlace = useCallback((place: Place) => {
    // Match EatsPage: commit the selected place so the native dialog has its title before focus.
    flushSync(() => setSelected(place));
    sheet.current?.showModal();
  }, []);

  function handleQuickJump(target: MapViewTarget) {
    playSfx('click');
    setActiveJump(target.id);

    const map = mapRef.current;
    if (!map) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      map.setView([target.lat, target.lng], target.zoom, { animate: false });
    } else {
      map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.75 });
    }
  }

  function handleEmptyReset() {
    playSfx('click');
    clearFilters();
  }

  return (
    <section aria-label="Interactive Campus Map">
      <CampusBanner icon={compass} title="Interactive Campus Map">
        Explore IIIT Allahabad and Jhalwa spots. Click any pin for prices, hours and details.
      </CampusBanner>

      <FilterBar
        idPrefix="map"
        className="mb-4"
        filters={filters}
        activeFilterCount={activeFilterCount}
        searchInputRef={searchInputRef}
        onQueryChange={setQuery}
        onCategoryChange={setCategory}
        onMaxPriceChange={setMaxPrice}
        onMinRatingChange={setMinRating}
        onTimeChange={setTime}
        onClearFilters={clearFilters}
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-labelledby="map-controls-label"
          className="flex flex-wrap items-center gap-2"
        >
          <span id="map-controls-label" className="sr-only">
            Map quick navigation
          </span>
          {QUICK_JUMP_TARGETS.map((target) => (
            <button
              key={target.id}
              type="button"
              disabled={isEmpty}
              aria-pressed={activeJump === target.id}
              onClick={() => handleQuickJump(target)}
              className="map-pill font-pixel"
            >
              {target.label}
            </button>
          ))}
        </div>
        <p role="status" className="text-sm font-bold text-muted">
          {filteredPlaces.length} {filteredPlaces.length === 1 ? 'pin' : 'pins'}
          {filters.time !== 'any' ? ` · ${getTimeContextLabel(filters.time)}` : ''}
        </p>
      </div>

      {/* Keep Leaflet mounted so clearing filters restores the user's exact pan and zoom. */}
      <div className="grid grid-cols-1">
        {isEmpty && (
          <EmptyStateCard
            view="map"
            className="z-10 col-start-1 row-start-1 self-start"
            actionLabel="Clear Filters"
            onAction={handleEmptyReset}
          />
        )}
        <RetroCard
          inert={isEmpty}
          className={['map-frame col-start-1 row-start-1 p-0', isEmpty ? 'invisible' : '']
            .filter(Boolean)
            .join(' ')}
        >
          <div className="campus-map">
            <MapContainer
              ref={mapRef}
              center={[CAMPUS_VIEW.lat, CAMPUS_VIEW.lng]}
              zoom={CAMPUS_VIEW.zoom}
              minZoom={MAP_MIN_ZOOM}
              maxZoom={MAP_MAX_ZOOM}
              scrollWheelZoom
            >
              <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} maxZoom={MAP_MAX_ZOOM} />
              {filteredPlaces.map((place) => (
                <PlaceMarker
                  key={place.slug}
                  place={place}
                  filterTime={filterTime}
                  onSelectPlace={showPlace}
                />
              ))}
            </MapContainer>
          </div>
        </RetroCard>
      </div>

      <PlaceDetailSheet ref={sheet} place={selected} filterTime={filterTime} />
    </section>
  );
}
