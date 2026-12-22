import { useEffect, useRef, useState, type RefObject } from 'react';
import type { LatLngExpression, Map as LeafletMap } from 'leaflet';
import type * as ReactLeaflet from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './map.css';
import CampusBanner from '../../components/CampusBanner';
import RetroButton from '../../components/RetroButton';
import { playSfx } from '../../lib/audio';
import { mockPlaces, type Place } from '../../lib/mockPlaces';
import compass from '../../../../../assets/sprites/explorer-compass.png';
import CategoryMarker from './CategoryMarker';

const IIITA: LatLngExpression = [25.4294, 81.7702];
const CAMPUS: LatLngExpression = [25.4294, 81.7702];
const JHALWA_GATE: LatLngExpression = [25.4318, 81.7722];

function MapCapture({
  mapRef,
  useMap,
}: {
  mapRef: RefObject<LeafletMap | null>;
  useMap: typeof ReactLeaflet.useMap;
}) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);
  return null;
}

export default function MapPage({ onFindFood }: { onFindFood: () => void }) {
  const mapRef = useRef<LeafletMap | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [mapModules, setMapModules] = useState<{
    MapContainer: typeof ReactLeaflet.MapContainer;
    TileLayer: typeof ReactLeaflet.TileLayer;
    useMap: typeof ReactLeaflet.useMap;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    import('react-leaflet').then((modules) =>
      setMapModules({
        MapContainer: modules.MapContainer,
        TileLayer: modules.TileLayer,
        useMap: modules.useMap,
      }),
    );
  }, []);
  const MapContainer = mapModules?.MapContainer;
  const TileLayer = mapModules?.TileLayer;
  const useMap = mapModules?.useMap;

  const flyTo = (position: LatLngExpression) => {
    playSfx('click');
    mapRef.current?.flyTo(position, 17, { duration: 1 });
  };

  return (
    <section className="map-page">
      <CampusBanner icon={compass} title="Interactive Campus Map">
        Get to know the hostels, gates, ATMs and food stops around Jhalwa.
      </CampusBanner>

      <div className="map-toolbar">
        <div className="map-jumps" aria-label="Map quick jumps">
          <button type="button" onClick={() => flyTo(CAMPUS)}>
            Campus
          </button>
          <button type="button" onClick={() => flyTo(JHALWA_GATE)}>
            Jhalwa Gate
          </button>
        </div>
        <RetroButton variant="primary" onClick={onFindFood}>
          Find food spots
        </RetroButton>
      </div>

      <div className="map-shell">
        {MapContainer && TileLayer && useMap ? (
          <MapContainer
            center={IIITA}
            zoom={16}
            minZoom={14}
            maxZoom={19}
            scrollWheelZoom
            className="campus-map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapCapture mapRef={mapRef} useMap={useMap} />
            {mockPlaces
              .filter((place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude))
              .map((place) => (
                <CategoryMarker key={place.slug} place={place} onSelectPlace={setSelectedPlace} />
              ))}
          </MapContainer>
        ) : (
          <div className="map-loading" aria-live="polite">
            Loading map…
          </div>
        )}
      </div>

      {selectedPlace && (
        <aside className="place-details-drawer" aria-label={`${selectedPlace.name} details`}>
          <button
            className="place-details-drawer__close"
            type="button"
            onClick={() => setSelectedPlace(null)}
            aria-label="Close place details"
          >
            ×
          </button>
          <p className="place-details-drawer__category">{selectedPlace.category}</p>
          <h2>{selectedPlace.name}</h2>
          <p>{selectedPlace.description}</p>
          {selectedPlace.address && <p>{selectedPlace.address}</p>}
        </aside>
      )}
    </section>
  );
}
