import maggiBowl from '../../../../assets/sprites/maggi-bowl.png';
import kulhadChai from '../../../../assets/sprites/kulhad-chai.png';
import atmKiosk from '../../../../assets/sprites/atm-kiosk.png';
import libraryBook from '../../../../assets/sprites/library-book.png';
import campusBench from '../../../../assets/sprites/campus-bench.png';
import cc3Building from '../../../../assets/sprites/cc3-building.png';
import hostelBuilding from '../../../../assets/sprites/hostel-building.png';

export interface PlaceHour {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
  crossesMidnight: boolean;
}

export interface PlaceItem {
  id: string;
  name: string;
  priceInr: number;
  category: string | null;
  isVeg: boolean;
  isPopular: boolean;
  isAvailable: boolean;
}

export interface Place {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  zone: string;
  latitude: number;
  longitude: number;
  address: string;
  /** Local repository sprite used as a representative place illustration. */
  imageUrl?: string;
  imageAlt?: string;
  avgCostForTwo: number;
  isLateNight: boolean;
  /** Static demo value until live opening hours are connected. */
  isOpen: boolean;
  hours: PlaceHour[];
  items: PlaceItem[];
}

const dailyHours = (
  days: number[],
  openTime: string,
  closeTime: string,
  crossesMidnight = false,
): PlaceHour[] =>
  days.map((dayOfWeek) => ({
    dayOfWeek,
    openTime,
    closeTime,
    isClosed: false,
    crossesMidnight,
  }));

export const mockPlaces: Place[] = [
  {
    id: 'place-bh1-nescafe',
    slug: 'bh1-nescafe-night-canteen',
    name: 'BH-1 Nescafe & Night Canteen',
    description: 'A go-to late-night hostel canteen for hot Maggi, cold coffee, and post-lab snacks.',
    category: 'food',
    zone: 'Boys Hostel Zone',
    latitude: 25.4312,
    longitude: 81.7689,
    address: 'Near Boys Hostel 1, IIIT Allahabad, Jhalwa, Prayagraj',
    imageUrl: maggiBowl,
    imageAlt: 'Pixel-art illustration of a bowl of Maggi noodles',
    avgCostForTwo: 140,
    isLateNight: true,
    isOpen: true,
    hours: dailyHours([0, 1, 2, 3, 4, 5, 6], '18:00', '03:30', true),
    items: [
      { id: 'seed-item-bh1-maggi', name: 'Cheese Masala Maggi', priceInr: 45, category: 'snacks', isVeg: true, isPopular: true, isAvailable: true },
      { id: 'seed-item-bh1-coffee', name: 'Iced Cold Coffee', priceInr: 50, category: 'beverages', isVeg: true, isPopular: true, isAvailable: true },
      { id: 'seed-item-bh1-bunmaska', name: 'Toasted Bun Maska', priceInr: 30, category: 'snacks', isVeg: true, isPopular: false, isAvailable: true },
    ],
  },
  {
    id: 'place-jhalwa-chai',
    slug: 'jhalwa-chauraha-chai-corner',
    name: 'Jhalwa Chauraha Chai & Samosa Corner',
    description: 'A classic roadside tea stop outside the main gate for evening chai and hot samosas.',
    category: 'food',
    zone: 'Jhalwa',
    latitude: 25.4328,
    longitude: 81.7731,
    address: 'Jhalwa Chauraha, Prayagraj',
    imageUrl: kulhadChai,
    imageAlt: 'Pixel-art illustration of a kulhad of chai',
    avgCostForTwo: 60,
    isLateNight: false,
    isOpen: true,
    hours: dailyHours([1, 6], '06:30', '22:00'),
    items: [
      { id: 'seed-item-jhalwa-chai', name: 'Adrak Cutting Chai', priceInr: 15, category: 'beverages', isVeg: true, isPopular: true, isAvailable: true },
      { id: 'seed-item-jhalwa-samosa', name: 'Aloo Samosa (2 pcs)', priceInr: 24, category: 'snacks', isVeg: true, isPopular: true, isAvailable: true },
    ],
  },
  {
    id: 'place-saraswati-medical',
    slug: 'saraswati-gate-medical-store',
    name: 'Saraswati Gate Medical & Essentials',
    description: 'A pharmacy and daily essentials shop close to the campus gate.',
    category: 'essentials',
    zone: 'Jhalwa',
    latitude: 25.4318,
    longitude: 81.7722,
    address: 'Saraswati Gate Road, Jhalwa, Prayagraj',
    imageUrl: atmKiosk,
    imageAlt: 'Pixel-art illustration of a small campus essentials kiosk',
    avgCostForTwo: 100,
    isLateNight: true,
    isOpen: false,
    hours: dailyHours([0, 1, 3, 5], '08:00', '01:00', true),
    items: [
      { id: 'seed-item-med-ors', name: 'Electral ORS Pack', priceInr: 22, category: 'pharmacy', isVeg: true, isPopular: true, isAvailable: true },
      { id: 'seed-item-med-aid', name: 'Bandage & Antiseptic Kit', priceInr: 65, category: 'pharmacy', isVeg: true, isPopular: false, isAvailable: true },
    ],
  },
  {
    id: 'place-library',
    slug: 'iiita-central-library-night-room',
    name: 'IIITA Central Library (Night Reading Room)',
    description: 'A quiet, air-conditioned study space with power outlets and extended exam-week hours.',
    category: 'study',
    zone: 'IIITA Campus',
    latitude: 25.4294,
    longitude: 81.7706,
    address: 'Central Library Block, IIIT Allahabad, Devghat, Jhalwa',
    imageUrl: libraryBook,
    imageAlt: 'Pixel-art illustration of a library book',
    avgCostForTwo: 0,
    isLateNight: true,
    isOpen: true,
    hours: dailyHours([1, 2, 3, 4, 5], '08:00', '02:00', true),
    items: [],
  },
  {
    id: 'place-muktaangan',
    slug: 'muktaangan-open-air-theatre',
    name: 'Muktaangan Open Air Theatre',
    description: 'The heart of IIITA cultural nights, Effervescence events, and evening jam sessions.',
    category: 'hangout',
    zone: 'IIITA Campus',
    latitude: 25.4299,
    longitude: 81.7701,
    address: 'Central Plaza, IIIT Allahabad',
    imageUrl: campusBench,
    imageAlt: 'Pixel-art illustration of a campus hangout bench',
    avgCostForTwo: 0,
    isLateNight: true,
    isOpen: true,
    hours: dailyHours([6], '00:00', '23:59'),
    items: [],
  },
  {
    id: 'place-lecture-hall',
    slug: 'admin-lecture-hall-complex',
    name: 'Lecture Hall Complex (CC-1 / CC-2)',
    description: 'Main academic labs, coding contest venues, and daytime classrooms.',
    category: 'campus',
    zone: 'IIITA Campus',
    latitude: 25.4288,
    longitude: 81.7712,
    address: 'Academic Block, IIIT Allahabad',
    imageUrl: cc3Building,
    imageAlt: 'Pixel-art illustration of an academic building',
    avgCostForTwo: 0,
    isLateNight: false,
    isOpen: true,
    hours: dailyHours([1], '08:00', '21:00'),
    items: [],
  },
  {
    id: 'place-health-centre',
    slug: 'iiita-health-centre',
    name: 'IIITA Health Centre & Ambulance Bay',
    description: 'The campus medical centre and emergency ambulance dispatch point.',
    category: 'essentials',
    zone: 'IIITA Campus',
    latitude: 25.4304,
    longitude: 81.7695,
    address: 'Health Centre Building, IIIT Allahabad',
    imageUrl: hostelBuilding,
    imageAlt: 'Pixel-art illustration of a campus building',
    avgCostForTwo: 0,
    isLateNight: true,
    isOpen: true,
    hours: dailyHours([0], '00:00', '23:59'),
    items: [],
  },
];

export const placeCategories = [
  { id: 'all', label: 'All places' },
  { id: 'food', label: 'Food & drinks' },
  { id: 'essentials', label: 'Essentials' },
  { id: 'study', label: 'Study' },
  { id: 'hangout', label: 'Hangouts' },
  { id: 'campus', label: 'Campus' },
] as const;

export function getPlacePriceRange(place: Place): { min: number; max: number } | null {
  const prices = place.items.filter((item) => item.isAvailable).map((item) => item.priceInr);
  if (prices.length > 0) {
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }
  if (place.avgCostForTwo > 0) {
    return { min: place.avgCostForTwo, max: place.avgCostForTwo };
  }
  return null;
}

export const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
