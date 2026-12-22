/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import type { DivIcon } from 'leaflet';
import type * as ReactLeaflet from 'react-leaflet';
import type { Place } from '../../lib/mockPlaces';
import { formatPriceRange, getPlaceStatus } from '../../lib/mockPlaces';

export const CATEGORY_LABELS = {
  food: 'Food',
  study: 'Study',
  essentials: 'Essentials',
  hangout: 'Hangout',
  campus: 'Campus',
} as const;

export const CATEGORY_COLORS = {
  food: '#d97706',
  study: '#2563eb',
  essentials: '#059669',
  hangout: '#9333ea',
  campus: '#475569',
} as const;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return entities[character] ?? character;
  });
}

export function createCategoryIcon(category: Place['category']) {
  const label = CATEGORY_LABELS[category];
  const color = CATEGORY_COLORS[category];
  return {
    options: {
      className: `campusquest-marker campusquest-marker--${category}`,
      html: `<span class="campusquest-marker__pin" role="img" aria-label="${escapeHtml(label)} marker" style="--marker-color:${color}"><span aria-hidden="true"></span></span>`,
      iconSize: [36, 36] as [number, number],
      iconAnchor: [18, 36] as [number, number],
      popupAnchor: [0, -34] as [number, number],
    },
  };
}

export default function CategoryMarker({
  place,
  onSelectPlace,
}: {
  place: Place;
  onSelectPlace: (place: Place) => void;
}) {
  const label = CATEGORY_LABELS[place.category];
  const [modules, setModules] = useState<{
    Marker: typeof ReactLeaflet.Marker;
    Popup: typeof ReactLeaflet.Popup;
  } | null>(null);
  const [icon, setIcon] = useState<DivIcon | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    Promise.all([import('leaflet'), import('react-leaflet')]).then(([leaflet, reactLeaflet]) => {
      const config = createCategoryIcon(place.category).options;
      setIcon(leaflet.default.divIcon(config));
      setModules({ Marker: reactLeaflet.Marker, Popup: reactLeaflet.Popup });
    });
  }, [place.category]);

  if (!modules) return null;
  const Marker = modules.Marker;
  const Popup = modules.Popup;

  return (
    <Marker
      position={[place.latitude, place.longitude]}
      icon={icon ?? undefined}
      alt={`${label} marker: ${place.name}`}
      title={`${label}: ${place.name}`}
    >
      <Popup>
        <div className="map-popup">
          <strong>{place.name}</strong>
          <span>{formatPriceRange(place)}</span>
          <span>{getPlaceStatus(place)}</span>
          <button type="button" onClick={() => onSelectPlace(place)}>
            View Details
          </button>
        </div>
      </Popup>
    </Marker>
  );
}
