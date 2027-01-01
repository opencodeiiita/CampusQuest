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
import { mockPlaces, type Place } from '../../lib/mockPlaces';
import FilterBar from '../eats/FilterBar';
import { PlaceTimeContext, usePlaceFilters } from '../eats/usePlaceFilters';
import PlaceDetailSheet from '../eats/PlaceDetailSheet';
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

const mappablePlaces = getMappablePlaces(mockPlaces);

export interface MapPageProps {
  onFindFood?: () => void;
}

export default function MapPage(_props: MapPageProps) {
  const [selected, setSelected] = useState<Place | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);

  const bar = usePlaceFilters(mappablePlaces);
  const { results } = bar;

  function showPlace(place: Place) {
    // Match EatsPage: commit the selected place so the native dialog has its title before focus.
    flushSync(() => setSelected(place));
    sheet.current?.showModal();
  }

  return (
    <section aria-label="Interactive Campus Map">
      <CampusBanner icon={compass} title="Interactive Campus Map">
        Explore IIIT Allahabad and Jhalwa spots. Click any pin for prices, hours and details.
      </CampusBanner>

      <FilterBar {...bar} />
      <PlaceTimeContext value={bar.at}>
        {results.length === 0 ? (
          <div role="status">
            <EmptyStateCard view="map" className="mt-4" onAction={bar.clear} />
          </div>
        ) : (
          <PlaceMap places={results} onSelect={showPlace} />
        )}

        <PlaceDetailSheet ref={sheet} place={selected} />
      </PlaceTimeContext>
    </section>
  );
}

function PlaceMap({ places, onSelect }: { places: Place[]; onSelect: (place: Place) => void }) {
  const [activeJump, setActiveJump] = useState<MapViewTarget['id']>(CAMPUS_VIEW.id);
  const mapRef = useRef<LeafletMap | null>(null);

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

  return (
    <>
      <div
        role="group"
        aria-labelledby="map-controls-label"
        className="my-4 flex flex-wrap items-center gap-2"
      >
        <span id="map-controls-label" className="sr-only">
          Map quick navigation
        </span>
        {QUICK_JUMP_TARGETS.map((target) => (
          <button
            key={target.id}
            type="button"
            aria-pressed={activeJump === target.id}
            onClick={() => handleQuickJump(target)}
            className="map-pill font-pixel"
          >
            {target.label}
          </button>
        ))}
        <p role="status" className="ml-auto text-sm font-bold">
          {places.length} {places.length === 1 ? 'pin' : 'pins'}
        </p>
      </div>

      <RetroCard className="map-frame p-0">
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
            {places.map((place) => (
              <CategoryMarker key={place.slug} place={place} onSelectPlace={onSelect} />
            ))}
          </MapContainer>
        </div>
      </RetroCard>
    </>
  );
}
