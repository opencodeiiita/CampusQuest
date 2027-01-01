import type { Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import compass from '../../../../../assets/sprites/explorer-compass.png';
import CampusBanner from '../../components/CampusBanner';
import RetroCard from '../../components/RetroCard';
import EmptyStateCard from '../../components/ui/EmptyStateCard';
import { playSfx } from '../../lib/audio';
import { type Place } from '../../lib/mockPlaces';
import FilterBar from '../eats/FilterBar';
import PlaceDetailSheet from '../eats/PlaceDetailSheet';
import { emptyFilters, FilterTime, usePlaceFilters } from '../eats/usePlaceFilters';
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

export interface MapPageProps {
  onFindFood?: () => void;
}

export default function MapPage(_props: MapPageProps) {
  const { filters, update, results } = usePlaceFilters();
  const [selected, setSelected] = useState<Place | null>(null);
  const [activeJump, setActiveJump] = useState<MapViewTarget>(CAMPUS_VIEW);
  const mapRef = useRef<LeafletMap | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);

  const places = getMappablePlaces(results);

  function showPlace(place: Place) {
    // Match EatsPage: commit the selected place so the native dialog has its title before focus.
    flushSync(() => setSelected(place));
    sheet.current?.showModal();
  }

  function handleQuickJump(target: MapViewTarget) {
    playSfx('click');
    setActiveJump(target);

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

  return (
    <section aria-label="Campus map">
      <CampusBanner icon={compass} title="Interactive Campus Map">
        Explore IIIT Allahabad and Jhalwa spots. Click any pin for prices, hours and details.
      </CampusBanner>

      <FilterBar filters={filters} update={update} />

      <FilterTime.Provider value={filters.time}>
        {!places.length ? (
          <EmptyStateCard
            view="map"
            actionLabel="Reset Filters"
            onAction={() => {
              playSfx('click');
              update(emptyFilters);
            }}
          />
        ) : (
          <>
            <div
              role="group"
              aria-labelledby="map-controls-label"
              className="mb-4 flex flex-wrap items-center gap-2"
            >
              <span id="map-controls-label" className="sr-only">
                Map quick navigation
              </span>
              {QUICK_JUMP_TARGETS.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  aria-pressed={activeJump.id === target.id}
                  onClick={() => handleQuickJump(target)}
                  className="map-pill font-pixel"
                >
                  {target.label}
                </button>
              ))}
            </div>

            <RetroCard className="map-frame p-0">
              <div className="campus-map">
                <MapContainer
                  ref={mapRef}
                  center={[activeJump.lat, activeJump.lng]}
                  zoom={activeJump.zoom}
                  minZoom={MAP_MIN_ZOOM}
                  maxZoom={MAP_MAX_ZOOM}
                  scrollWheelZoom
                >
                  <TileLayer
                    url={OSM_TILE_URL}
                    attribution={OSM_ATTRIBUTION}
                    maxZoom={MAP_MAX_ZOOM}
                  />
                  {places.map((place) => (
                    <CategoryMarker key={place.slug} place={place} onSelectPlace={showPlace} />
                  ))}
                </MapContainer>
              </div>
            </RetroCard>
          </>
        )}

        <PlaceDetailSheet ref={sheet} place={selected} />
      </FilterTime.Provider>
    </section>
  );
}
