import type { PlaceCategory } from '@campusquest/shared';
import campusBench from '../../../../../assets/sprites/campus-bench.png';
import campusSignpost from '../../../../../assets/sprites/campus-signpost.png';
import cc3Building from '../../../../../assets/sprites/cc3-building.png';
import coldCoffee from '../../../../../assets/sprites/cold-coffee.png';
import jhalwaSamosa from '../../../../../assets/sprites/jhalwa-samosa.png';
import kulhadChai from '../../../../../assets/sprites/kulhad-chai.png';
import libraryBook from '../../../../../assets/sprites/library-book.png';
import nightCanteen from '../../../../../assets/sprites/night-canteen.png';
import parathaPlate from '../../../../../assets/sprites/paratha-plate.png';
import questKey from '../../../../../assets/sprites/quest-key.png';

const SLUG_SPRITES: Record<string, string> = {
  'bh1-nescafe-night-canteen': nightCanteen,
  'jhalwa-chauraha-chai-corner': kulhadChai,
  'jhalwa-gate-paratha-point': parathaPlate,
  'sac-cold-coffee-cafeteria': coldCoffee,
  'saraswati-gate-medical-store': questKey,
  'iiita-central-library-night-room': libraryBook,
  'muktaangan-open-air-theatre': campusBench,
  'admin-lecture-hall-complex': cc3Building,
  'iiita-health-centre': campusSignpost,
};

const CATEGORY_SPRITES: Record<PlaceCategory, string> = {
  food: jhalwaSamosa,
  study: libraryBook,
  essentials: questKey,
  hangout: campusBench,
  campus: cc3Building,
};

export function getPlaceSprite(slug: string, category: PlaceCategory): string {
  return SLUG_SPRITES[slug] ?? CATEGORY_SPRITES[category];
}
