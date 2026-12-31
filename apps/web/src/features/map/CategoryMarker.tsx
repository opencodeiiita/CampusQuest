import L from 'leaflet';
import { useMemo } from 'react';
import { Marker, Popup } from 'react-leaflet';
import { formatPriceRange, getPlaceStatus, type Place } from '../../lib/mockPlaces';
import { buildCategoryMarkerHtml, getMarkerAriaLabel } from './mapHelpers';

const statusColors = {
  Open: 'text-open-green',
  Closed: 'text-closed-red',
  'Hours unlisted': 'text-muted',
} as const;

export interface CategoryMarkerProps {
  place: Place;
  onSelectPlace: (place: Place) => void;
}

export default function CategoryMarker({ place, onSelectPlace }: CategoryMarkerProps) {
  const ariaLabel = getMarkerAriaLabel(place);
  const status = getPlaceStatus(place);
  const priceRange = formatPriceRange(place);

  // The marker box is the touch target: 44x54 so it clears the 44px minimum used across the app.
  // The 34x42 pin art is centred and bottom-anchored in CSS, so the tip stays on the coordinate.
  // Memoize the divIcon so Leaflet doesn't rebuild the DOM icon on unrelated re-renders.
  const icon = useMemo(
    () =>
      L.divIcon({
        className: 'campus-marker',
        html: buildCategoryMarkerHtml(place.category),
        iconSize: [44, 54],
        // Bottom-centre tip of the pin aligns directly to [latitude, longitude].
        iconAnchor: [22, 54],
        popupAnchor: [0, -46],
      }),
    [place.category],
  );

  return (
    <Marker
      position={[place.latitude, place.longitude]}
      icon={icon}
      title={place.name}
      eventHandlers={{
        // Leaflet's divIcon does not expose an aria-label on the interactive marker node automatically.
        add: (event) => {
          event.target.getElement()?.setAttribute('aria-label', ariaLabel);
        },
      }}
    >
      <Popup
        className="campus-popup"
        minWidth={200}
        maxWidth={240}
        autoPanPaddingTopLeft={[56, 16]}
        autoPanPaddingBottomRight={[16, 28]}
      >
        <div className="campus-popup-body" data-place-category={place.category}>
          <div className="campus-popup-meta">
            <span className="place-category">{place.category}</span>
            <span className={`font-bold ${statusColors[status]}`}>
              <span className="mr-1 inline-block size-2 bg-current align-middle" />
              {status}
            </span>
          </div>
          <p className="campus-popup-name">{place.name}</p>
          <p className="campus-popup-price">{priceRange}</p>
          <button
            type="button"
            className="campus-popup-action font-pixel"
            aria-haspopup="dialog"
            onClick={() => onSelectPlace(place)}
          >
            View Details
          </button>
        </div>
      </Popup>
    </Marker>
  );
}
