import type { PlaceCategory } from '@campusquest/shared';

// Shapes mirror the Place, PlaceHour and PlaceItem models in apps/api/prisma/schema.prisma,
// so this mock can be swapped for the response of GET /api/places in Week 2.

export interface PlaceHour {
  /** 0 is Sunday and 6 is Saturday, matching Date.getDay(). */
  dayOfWeek: number;
  /** 24-hour "HH:MM". */
  openTime: string;
  closeTime: string;
  isClosed?: boolean;
  /** The row closes after midnight and belongs to the day it opens on. */
  crossesMidnight: boolean;
}

export interface PlaceItem {
  id: string;
  name: string;
  priceInr: number;
  category: string | null;
  isVeg: boolean;
  isPopular: boolean;
}

export interface Place {
  slug: string;
  name: string;
  description: string | null;
  category: PlaceCategory;
  zone: string;
  latitude: number;
  longitude: number;
  address: string | null;
  avgCostForTwo: number | null;
  isLateNight: boolean;
  hours: PlaceHour[];
  items: PlaceItem[];
}

// Copied from apps/api/prisma/seed.ts so local mode shows the same places as the database.
export const mockPlaces: Place[] = [
  {
    slug: 'iiita-central-library-night-room',
    name: 'IIITA Central Library (Night Reading Room)',
    description:
      'Quiet air-conditioned study hall with power outlets open past midnight during exams.',
    category: 'study',
    zone: 'IIITA Campus',
    latitude: 25.4294,
    longitude: 81.7706,
    address: 'Central Library Block, IIIT Allahabad, Devghat, Jhalwa',
    avgCostForTwo: 0,
    isLateNight: true,
    hours: [
      { dayOfWeek: 1, openTime: '08:00', closeTime: '02:00', crossesMidnight: true },
      { dayOfWeek: 2, openTime: '08:00', closeTime: '02:00', crossesMidnight: true },
      { dayOfWeek: 3, openTime: '08:00', closeTime: '02:00', crossesMidnight: true },
      { dayOfWeek: 4, openTime: '08:00', closeTime: '02:00', crossesMidnight: true },
      { dayOfWeek: 5, openTime: '08:00', closeTime: '02:00', crossesMidnight: true },
    ],
    items: [],
  },
  {
    slug: 'bh1-nescafe-night-canteen',
    name: 'BH-1 Nescafe & Night Canteen',
    description: 'Go-to late-night hostel canteen for hot Maggi, cold coffee, and post-lab snacks.',
    category: 'food',
    zone: 'Boys Hostel Zone',
    latitude: 25.4312,
    longitude: 81.7689,
    address: 'Near Boys Hostel 1, IIIT Allahabad',
    avgCostForTwo: 140,
    isLateNight: true,
    hours: [
      { dayOfWeek: 0, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
      { dayOfWeek: 1, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
      { dayOfWeek: 2, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
      { dayOfWeek: 3, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
      { dayOfWeek: 4, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
      { dayOfWeek: 5, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
      { dayOfWeek: 6, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
    ],
    items: [
      {
        id: 'seed-item-bh1-maggi',
        name: 'Cheese Masala Maggi',
        priceInr: 45,
        category: 'snacks',
        isVeg: true,
        isPopular: true,
      },
      {
        id: 'seed-item-bh1-coffee',
        name: 'Iced Cold Coffee',
        priceInr: 50,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
      },
      {
        id: 'seed-item-bh1-bunmaska',
        name: 'Toasted Bun Maska',
        priceInr: 30,
        category: 'snacks',
        isVeg: true,
        isPopular: false,
      },
    ],
  },
  {
    slug: 'jhalwa-chauraha-chai-corner',
    name: 'Jhalwa Chauraha Chai & Samosa Corner',
    description:
      'Classic roadside tea stall outside the main gate for evening chai and hot samosas.',
    category: 'food',
    zone: 'Jhalwa',
    latitude: 25.4328,
    longitude: 81.7731,
    address: 'Jhalwa Chauraha, Prayagraj',
    avgCostForTwo: 60,
    isLateNight: false,
    hours: [
      { dayOfWeek: 1, openTime: '06:30', closeTime: '22:00', crossesMidnight: false },
      { dayOfWeek: 6, openTime: '06:30', closeTime: '22:00', crossesMidnight: false },
    ],
    items: [
      {
        id: 'seed-item-jhalwa-chai',
        name: 'Adrak Cutting Chai',
        priceInr: 15,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
      },
      {
        id: 'seed-item-jhalwa-samosa',
        name: 'Aloo Samosa (2 pcs)',
        priceInr: 24,
        category: 'snacks',
        isVeg: true,
        isPopular: true,
      },
    ],
  },
  {
    slug: 'saraswati-gate-medical-store',
    name: 'Saraswati Gate Medical & Essentials',
    description: 'Late-evening pharmacy and daily essentials shop near the campus gate.',
    category: 'essentials',
    zone: 'Jhalwa',
    latitude: 25.4318,
    longitude: 81.7722,
    address: 'Saraswati Gate Road, Jhalwa',
    avgCostForTwo: 100,
    isLateNight: true,
    hours: [
      { dayOfWeek: 0, openTime: '08:00', closeTime: '01:00', crossesMidnight: true },
      { dayOfWeek: 1, openTime: '08:00', closeTime: '01:00', crossesMidnight: true },
      { dayOfWeek: 3, openTime: '08:00', closeTime: '01:00', crossesMidnight: true },
      { dayOfWeek: 5, openTime: '08:00', closeTime: '01:00', crossesMidnight: true },
    ],
    items: [
      {
        id: 'seed-item-med-ors',
        name: 'Electral ORS Pack',
        priceInr: 22,
        category: 'pharmacy',
        isVeg: true,
        isPopular: true,
      },
      {
        id: 'seed-item-med-aid',
        name: 'Bandage & Antiseptic Kit',
        priceInr: 65,
        category: 'pharmacy',
        isVeg: true,
        isPopular: false,
      },
    ],
  },
  {
    slug: 'muktaangan-open-air-theatre',
    name: 'Muktaangan Open Air Theatre',
    description:
      'Heart of IIITA cultural nights, Effervescence events, and late-evening jam sessions.',
    category: 'hangout',
    zone: 'IIITA Campus',
    latitude: 25.4299,
    longitude: 81.7701,
    address: 'Central Plaza, IIIT Allahabad',
    avgCostForTwo: 0,
    isLateNight: true,
    hours: [{ dayOfWeek: 6, openTime: '00:00', closeTime: '23:59', crossesMidnight: false }],
    items: [],
  },
  {
    slug: 'admin-lecture-hall-complex',
    name: 'Lecture Hall Complex (CC-1 / CC-2)',
    description: 'Main academic labs, coding contest venues, and daytime classrooms.',
    category: 'campus',
    zone: 'IIITA Campus',
    latitude: 25.4288,
    longitude: 81.7712,
    address: 'Academic Block, IIIT Allahabad',
    avgCostForTwo: 0,
    isLateNight: false,
    hours: [{ dayOfWeek: 1, openTime: '08:00', closeTime: '21:00', crossesMidnight: false }],
    items: [],
  },
  {
    slug: 'iiita-health-centre',
    name: 'IIITA Health Centre & Ambulance Bay',
    description: '24/7 campus medical clinic and emergency ambulance dispatch point.',
    category: 'essentials',
    zone: 'IIITA Campus',
    latitude: 25.4304,
    longitude: 81.7695,
    address: 'Health Centre Building, IIIT Allahabad',
    avgCostForTwo: 0,
    isLateNight: true,
    hours: [{ dayOfWeek: 0, openTime: '00:00', closeTime: '23:59', crossesMidnight: false }],
    items: [],
  },
];

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** "Rs. 15 - Rs. 50" from the menu, falling back to cost for two, then "Free". */
export function formatPriceRange(place: Place): string {
  const prices = place.items.map((item) => item.priceInr);
  if (prices.length > 0) {
    const low = Math.min(...prices);
    const high = Math.max(...prices);
    return low === high ? `Rs. ${low}` : `Rs. ${low} - Rs. ${high}`;
  }
  if (place.avgCostForTwo) return `Rs. ${place.avgCostForTwo} for two`;
  return 'Free';
}

function minutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

// shortcut: local placeholder for the Open/Closed badge, replace with the shared hours engine when it lands.
export function isOpenAt(place: Place, at: Date): boolean {
  const day = at.getDay();
  const now = at.getHours() * 60 + at.getMinutes();
  return place.hours.some((hour) => {
    if (hour.isClosed) return false;
    const open = minutes(hour.openTime);
    const close = minutes(hour.closeTime);
    if (hour.dayOfWeek === day) {
      return hour.crossesMidnight ? now >= open : now >= open && now < close;
    }
    // Yesterday's late-night row still running after midnight.
    return hour.crossesMidnight && hour.dayOfWeek === (day + 6) % 7 && now < close;
  });
}
