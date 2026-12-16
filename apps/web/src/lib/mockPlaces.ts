import type { PlaceCategory, PlaceHourInput, PlaceItemInput } from '@campusquest/shared';
import canteenSprite from '../../../../assets/sprites/night-canteen.png';
import samosaSprite from '../../../../assets/sprites/jhalwa-samosa.png';
import chaiSprite from '../../../../assets/sprites/kulhad-chai.png';
import parathaSprite from '../../../../assets/sprites/paratha-plate.png';
import juiceSprite from '../../../../assets/sprites/jhalwa-juice-cart.png';
import dhoklaSprite from '../../../../assets/sprites/cafe-dhokla.png';
import bookSprite from '../../../../assets/sprites/library-book.png';
import clocktowerSprite from '../../../../assets/sprites/admin-clocktower.png';
import cc3Sprite from '../../../../assets/sprites/cc3-building.png';
import lampSprite from '../../../../assets/sprites/study-lamp.png';

export interface PlaceHour extends PlaceHourInput {
  id: string;
}

export interface PlaceItem extends PlaceItemInput {
  id: string;
  isVeg: boolean;
  isPopular: boolean;
  isAvailable: boolean;
}

export interface PlaceLorePreview {
  id: string;
  author: string;
  era: string;
  title: string;
  excerpt: string;
}

export interface Place {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: PlaceCategory;
  zone: string;
  latitude: number;
  longitude: number;
  address: string;
  landmark: string;
  avgCostForTwo: number;
  isLateNight: boolean;
  sprite: string;
  place_hours: PlaceHour[];
  place_items: PlaceItem[];
  lores: PlaceLorePreview[];
}

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  food: 'Food & Chai',
  essentials: 'Essentials',
  study: 'Study Spot',
  hangout: 'Hangout',
  campus: 'Campus',
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const mockPlaces: Place[] = [
  {
    id: 'mock-place-bh1-nescafe',
    slug: 'bh1-nescafe-night-canteen',
    name: 'BH-1 Nescafe & Night Canteen',
    description: 'Go-to late-night hostel canteen for hot Maggi, cold coffee, and post-lab snacks.',
    category: 'food',
    zone: 'Boys Hostel Zone',
    latitude: 25.4312,
    longitude: 81.7689,
    address: 'Near Boys Hostel 1, IIIT Allahabad',
    landmark: 'Opposite BH-1 Central Courtyard',
    avgCostForTwo: 140,
    isLateNight: true,
    sprite: canteenSprite,
    place_hours: DAY_NAMES.map((_, dayOfWeek) => ({
      id: `bh1-hr-${dayOfWeek}`,
      dayOfWeek,
      openTime: '18:00',
      closeTime: '03:30',
      isClosed: false,
      crossesMidnight: true,
    })),
    place_items: [
      {
        id: 'seed-item-bh1-maggi',
        name: 'Cheese Masala Maggi',
        priceInr: 45,
        category: 'snacks',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'seed-item-bh1-coffee',
        name: 'Iced Cold Coffee',
        priceInr: 50,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'seed-item-bh1-bunmaska',
        name: 'Toasted Bun Maska',
        priceInr: 30,
        category: 'snacks',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
    ],
    lores: [
      {
        id: 'lore-bh1-1',
        author: '@iiita_student',
        era: 'Sem 3 Hackathon Season',
        title: '02:30 AM Fuel Stop Before Lab Eval',
        excerpt:
          'Nobody leaves a 3 AM debugging marathon without a double-cheese Maggi and iced coffee tray from BH-1.',
      },
    ],
  },
  {
    id: 'mock-place-jhalwa-chai',
    slug: 'jhalwa-chauraha-chai-corner',
    name: 'Jhalwa Chauraha Chai & Samosa Corner',
    description:
      'Classic roadside tea stall outside the main gate for evening chai and hot samosas.',
    category: 'food',
    zone: 'Jhalwa',
    latitude: 25.4328,
    longitude: 81.7731,
    address: 'Jhalwa Chauraha, Prayagraj',
    landmark: '30m left of Main Gate crossing',
    avgCostForTwo: 60,
    isLateNight: false,
    sprite: chaiSprite,
    place_hours: [
      {
        id: 'chai-hr-1',
        dayOfWeek: 1,
        openTime: '06:30',
        closeTime: '22:00',
        isClosed: false,
        crossesMidnight: false,
      },
      {
        id: 'chai-hr-2',
        dayOfWeek: 2,
        openTime: '06:30',
        closeTime: '22:00',
        isClosed: false,
        crossesMidnight: false,
      },
      {
        id: 'chai-hr-3',
        dayOfWeek: 3,
        openTime: '06:30',
        closeTime: '22:00',
        isClosed: false,
        crossesMidnight: false,
      },
      {
        id: 'chai-hr-4',
        dayOfWeek: 4,
        openTime: '06:30',
        closeTime: '22:00',
        isClosed: false,
        crossesMidnight: false,
      },
      {
        id: 'chai-hr-5',
        dayOfWeek: 5,
        openTime: '06:30',
        closeTime: '22:00',
        isClosed: false,
        crossesMidnight: false,
      },
      {
        id: 'chai-hr-6',
        dayOfWeek: 6,
        openTime: '06:30',
        closeTime: '22:00',
        isClosed: false,
        crossesMidnight: false,
      },
    ],
    place_items: [
      {
        id: 'seed-item-jhalwa-chai',
        name: 'Adrak Cutting Chai',
        priceInr: 15,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'seed-item-jhalwa-samosa',
        name: 'Aloo Samosa (2 pcs)',
        priceInr: 24,
        category: 'snacks',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
    ],
    lores: [
      {
        id: 'lore-chai-1',
        author: '@senior_2025',
        era: 'Post-Midsem Fridays',
        title: 'First Walk Outside Campus',
        excerpt:
          'Every fresher wing remembers their first group walk to Chauraha right after 5 PM Friday labs.',
      },
    ],
  },
  {
    id: 'mock-place-jhalwa-paratha',
    slug: 'jhalwa-lane-paratha-point',
    name: 'Jhalwa Lane Aloo Paratha & Poha Point',
    description:
      'Hearty student dhaba serving stuffed tawa parathas, rajma bowls, and morning poha.',
    category: 'food',
    zone: 'Jhalwa',
    latitude: 25.4321,
    longitude: 81.7736,
    address: 'Saraswati Bazaar Lane, Jhalwa',
    landmark: 'Opposite Jhalwa Auto Stand',
    avgCostForTwo: 150,
    isLateNight: false,
    sprite: parathaSprite,
    place_hours: DAY_NAMES.map((_, dayOfWeek) => ({
      id: `paratha-hr-${dayOfWeek}`,
      dayOfWeek,
      openTime: '07:30',
      closeTime: '23:00',
      isClosed: false,
      crossesMidnight: false,
    })),
    place_items: [
      {
        id: 'item-jhalwa-paratha-1',
        name: 'Butter Aloo Paratha + Curd',
        priceInr: 55,
        category: 'meals',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-jhalwa-paratha-2',
        name: 'Indori Poha Bowl',
        priceInr: 40,
        category: 'breakfast',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
      {
        id: 'item-jhalwa-paratha-3',
        name: 'Paneer Bhurji Combo',
        priceInr: 150,
        category: 'meals',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
    ],
    lores: [],
  },
  {
    id: 'mock-place-juice-cart',
    slug: 'sac-lawn-juice-shakes-cart',
    name: 'SAC Lawn Fresh Juice & Shake Stall',
    description:
      'Post-practice refresher stand near Student Activity Centre for mosambi juice and thick shakes.',
    category: 'food',
    zone: 'IIITA Campus',
    latitude: 25.4297,
    longitude: 81.7697,
    address: 'Beside Student Activity Centre, IIIT Allahabad',
    landmark: 'Next to Basketball Courts',
    avgCostForTwo: 110,
    isLateNight: false,
    sprite: juiceSprite,
    place_hours: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      id: `juice-hr-${dayOfWeek}`,
      dayOfWeek,
      openTime: '10:00',
      closeTime: '21:30',
      isClosed: false,
      crossesMidnight: false,
    })),
    place_items: [
      {
        id: 'item-juice-mosambi',
        name: 'Fresh Mosambi Juice',
        priceInr: 45,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-juice-banana',
        name: 'Banana Peanut Shake',
        priceInr: 65,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
    ],
    lores: [],
  },
  {
    id: 'mock-place-gh-dhokla',
    slug: 'visitor-gate-dhokla-snacks',
    name: 'Devghat Market Samosa & Dhokla Spot',
    description:
      'Quick takeaway counter near Saraswati Gate for steamed khaman dhokla and crispy cutlets.',
    category: 'food',
    zone: 'Jhalwa',
    latitude: 25.4316,
    longitude: 81.7726,
    address: 'Devghat Main Road, Jhalwa',
    landmark: 'Two shops east of Saraswati Medical',
    avgCostForTwo: 90,
    isLateNight: false,
    sprite: dhoklaSprite,
    place_hours: DAY_NAMES.map((_, dayOfWeek) => ({
      id: `dhokla-hr-${dayOfWeek}`,
      dayOfWeek,
      openTime: '09:00',
      closeTime: '21:00',
      isClosed: false,
      crossesMidnight: false,
    })),
    place_items: [
      {
        id: 'item-dhokla-plate',
        name: 'Khaman Dhokla Plate',
        priceInr: 40,
        category: 'snacks',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-samosa-chaat',
        name: 'Dahi Samosa Chaat',
        priceInr: 50,
        category: 'snacks',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
    ],
    lores: [],
  },
  {
    id: 'mock-place-saraswati-medical',
    slug: 'saraswati-gate-medical-store',
    name: 'Saraswati Gate Medical & Essentials',
    description: 'Late-evening pharmacy and daily essentials shop near the campus gate.',
    category: 'essentials',
    zone: 'Jhalwa',
    latitude: 25.4318,
    longitude: 81.7722,
    address: 'Saraswati Gate Road, Jhalwa',
    landmark: '20m outside IIITA Saraswati Gate',
    avgCostForTwo: 100,
    isLateNight: true,
    sprite: samosaSprite,
    place_hours: [0, 1, 3, 5].map((dayOfWeek) => ({
      id: `med-hr-${dayOfWeek}`,
      dayOfWeek,
      openTime: '08:00',
      closeTime: '01:00',
      isClosed: false,
      crossesMidnight: true,
    })),
    place_items: [
      {
        id: 'seed-item-med-ors',
        name: 'Electral ORS Pack',
        priceInr: 22,
        category: 'pharmacy',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'seed-item-med-aid',
        name: 'Bandage & Antiseptic Kit',
        priceInr: 65,
        category: 'pharmacy',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
    ],
    lores: [],
  },
  {
    id: 'mock-place-library',
    slug: 'iiita-central-library-night-room',
    name: 'IIITA Central Library (Night Reading Room)',
    description:
      'Quiet air-conditioned study hall with power outlets open past midnight during exams.',
    category: 'study',
    zone: 'IIITA Campus',
    latitude: 25.4294,
    longitude: 81.7706,
    address: 'Central Library Block, IIIT Allahabad, Devghat, Jhalwa',
    landmark: 'Ground Floor West Wing',
    avgCostForTwo: 0,
    isLateNight: true,
    sprite: bookSprite,
    place_hours: [1, 2, 3, 4, 5].map((dayOfWeek) => ({
      id: `lib-hr-${dayOfWeek}`,
      dayOfWeek,
      openTime: '08:00',
      closeTime: '02:00',
      isClosed: false,
      crossesMidnight: true,
    })),
    place_items: [],
    lores: [
      {
        id: 'lore-lib-1',
        author: '@batch_2024',
        era: 'End-Sem Week',
        title: 'Seat Reservations at 8 PM Sharp',
        excerpt:
          'Corner tables next to the power strip fill up twenty minutes after dinner mess closes.',
      },
    ],
  },
  {
    id: 'mock-place-muktaangan',
    slug: 'muktaangan-open-air-theatre',
    name: 'Muktaangan Open Air Theatre',
    description:
      'Heart of IIITA cultural nights, Effervescence events, and late-evening jam sessions.',
    category: 'hangout',
    zone: 'IIITA Campus',
    latitude: 25.4299,
    longitude: 81.7701,
    address: 'Central Plaza, IIIT Allahabad',
    landmark: 'Amphitheatre steps below Admin Clocktower',
    avgCostForTwo: 0,
    isLateNight: true,
    sprite: lampSprite,
    place_hours: [
      {
        id: 'mukt-hr-6',
        dayOfWeek: 6,
        openTime: '00:00',
        closeTime: '23:59',
        isClosed: false,
        crossesMidnight: false,
      },
    ],
    place_items: [],
    lores: [],
  },
  {
    id: 'mock-place-lhc-cc',
    slug: 'admin-lecture-hall-complex',
    name: 'Lecture Hall Complex (CC-1 / CC-2)',
    description: 'Main academic labs, coding contest venues, and daytime classrooms.',
    category: 'campus',
    zone: 'IIITA Campus',
    latitude: 25.4288,
    longitude: 81.7712,
    address: 'Academic Block, IIIT Allahabad',
    landmark: 'Central Academic Quad near Clocktower',
    avgCostForTwo: 0,
    isLateNight: false,
    sprite: cc3Sprite,
    place_hours: [
      {
        id: 'lhc-hr-1',
        dayOfWeek: 1,
        openTime: '08:00',
        closeTime: '21:00',
        isClosed: false,
        crossesMidnight: false,
      },
    ],
    place_items: [],
    lores: [],
  },
  {
    id: 'mock-place-health-centre',
    slug: 'iiita-health-centre',
    name: 'IIITA Health Centre & Ambulance Bay',
    description: '24/7 campus medical clinic and emergency ambulance dispatch point.',
    category: 'essentials',
    zone: 'IIITA Campus',
    latitude: 25.4304,
    longitude: 81.7695,
    address: 'Health Centre Building, IIIT Allahabad',
    landmark: 'Beside Faculty Residences turn',
    avgCostForTwo: 0,
    isLateNight: true,
    sprite: clocktowerSprite,
    place_hours: [
      {
        id: 'hc-hr-0',
        dayOfWeek: 0,
        openTime: '00:00',
        closeTime: '23:59',
        isClosed: false,
        crossesMidnight: false,
      },
    ],
    place_items: [],
    lores: [],
  },
];

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Evaluates open/closed status for a Place at the given timestamp, supporting crossesMidnight windows. */
export function isPlaceOpenAt(place: Place, now: Date = new Date()): boolean {
  const day = now.getDay();
  const prevDay = (day + 6) % 7;
  const mins = now.getHours() * 60 + now.getMinutes();

  for (const h of place.place_hours) {
    if (h.isClosed) continue;
    const openMins = parseMinutes(h.openTime);
    const closeMins = parseMinutes(h.closeTime);

    if (h.dayOfWeek === day) {
      if (h.crossesMidnight) {
        if (mins >= openMins) return true;
      } else if (mins >= openMins && mins <= closeMins) {
        return true;
      }
    }

    if (h.crossesMidnight && h.dayOfWeek === prevDay && mins <= closeMins) {
      return true;
    }
  }
  return false;
}

/** Formats a readable price range label in Rs. from menu items or avgCostForTwo. */
export function formatPlacePriceRange(place: Place): string {
  if (place.place_items.length > 0) {
    const prices = place.place_items.map((item) => item.priceInr);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `Rs. ${min}` : `Rs. ${min} - Rs. ${max}`;
  }
  if (place.avgCostForTwo > 0) {
    return `~Rs. ${place.avgCostForTwo} for two`;
  }
  return 'Free / Open Access';
}

/** Builds a complete 7-day display schedule ordered Mon -> Sun. */
export function buildWeeklySchedule(
  hours: PlaceHour[],
  today: number = new Date().getDay(),
): Array<{
  dayOfWeek: number;
  dayLabel: string;
  hoursLabel: string;
  isToday: boolean;
  isOpenDay: boolean;
}> {
  const byDay = new Map(hours.map((h) => [h.dayOfWeek, h]));
  const orderedDays = [1, 2, 3, 4, 5, 6, 0];

  return orderedDays.map((dayOfWeek) => {
    const row = byDay.get(dayOfWeek);
    let hoursLabel = 'Closed / By notice';
    let isOpenDay = false;
    if (row && !row.isClosed) {
      isOpenDay = true;
      hoursLabel =
        row.openTime === '00:00' && row.closeTime === '23:59'
          ? 'Open 24 Hours'
          : `${row.openTime} - ${row.closeTime}${row.crossesMidnight ? ' (+1d)' : ''}`;
    }
    return {
      dayOfWeek,
      dayLabel: DAY_NAMES[dayOfWeek] ?? 'Day',
      hoursLabel,
      isToday: dayOfWeek === today,
      isOpenDay,
    };
  });
}
