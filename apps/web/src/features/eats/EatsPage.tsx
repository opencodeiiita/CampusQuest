import { useCallback, useState } from 'react';
import samosa from '../../../../../assets/sprites/jhalwa-samosa.png';
import maggi from '../../../../../assets/sprites/maggi-bowl.png';
import canteen from '../../../../../assets/sprites/night-canteen.png';
import chai from '../../../../../assets/sprites/kulhad-chai.png';
import compass from '../../../../../assets/sprites/explorer-compass.png';
import CampusBanner from '../../components/CampusBanner';
import { isOpenAt, mockPlaces, type Place } from '../../lib/mockPlaces';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';

// The Eats tab lists food spots and the services students need nearby.
const EATS_CATEGORIES = new Set<string>(['food', 'essentials']);

const ICONS: Record<string, string> = {
  'bh1-nescafe-night-canteen': canteen,
  'jhalwa-chauraha-chai-corner': chai,
};

function iconFor(place: Place): string {
  return ICONS[place.slug] ?? (place.category === 'food' ? samosa : compass);
}

export default function EatsPage() {
  const [selected, setSelected] = useState<Place | null>(null);
  const close = useCallback(() => setSelected(null), []);
  const now = new Date();
  const places = mockPlaces.filter((place) => EATS_CATEGORIES.has(place.category));

  return (
    <section>
      <CampusBanner icon={maggi} title="Campus & Jhalwa Eats">
        Grab a quick samosa between lectures or meet friends for chai after class.
      </CampusBanner>
      <div className="grid gap-5 sm:grid-cols-2">
        {places.map((place) => (
          <PlaceCard
            key={place.slug}
            place={place}
            icon={iconFor(place)}
            isOpen={isOpenAt(place, now)}
            onOpen={setSelected}
          />
        ))}
      </div>
      {selected && (
        <PlaceDetailSheet
          place={selected}
          icon={iconFor(selected)}
          isOpen={isOpenAt(selected, now)}
          onClose={close}
        />
      )}
    </section>
  );
}
