import type { PlaceCategory } from '@campusquest/shared';

export interface PlaceHour {
  id: string;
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

export interface PlaceLore {
  id: string;
  title: string;
  content: string;
  era: string | null;
  authorHandle: string;
  upvotes: number;
}

export interface Place {
  id: string;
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
  status: 'approved' | 'pending' | 'rejected';
  hours: PlaceHour[];
  items: PlaceItem[];
  lores?: PlaceLore[];
}

export interface PlaceOpenStatus {
  isOpen: boolean;
  label: string;
  detail: string;
}

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const PLACE_CATEGORY_LABELS: Record<PlaceCategory, string> = {
  food: 'Food',
  study: 'Study',
  essentials: 'Essentials',
  hangout: 'Hangout',
  campus: 'Campus',
};

const IST_OFFSET_MINUTES = 330;

function parseMinutes(hhmm: string): number {
  const [hoursStr, minutesStr] = hhmm.split(':');
  return Number(hoursStr) * 60 + Number(minutesStr);
}

export function getIstClock(now: Date = new Date()): { dayOfWeek: number; minutes: number } {
  const istDate = new Date(now.getTime() + IST_OFFSET_MINUTES * 60_000);
  return {
    dayOfWeek: istDate.getUTCDay(),
    minutes: istDate.getUTCHours() * 60 + istDate.getUTCMinutes(),
  };
}

export function getPlaceOpenStatus(hours: PlaceHour[], now: Date = new Date()): PlaceOpenStatus {
  if (hours.length === 0) {
    return { isOpen: false, label: 'Hours N/A', detail: 'Timings unverified' };
  }

  const { dayOfWeek, minutes } = getIstClock(now);
  const yesterday = (dayOfWeek + 6) % 7;

  // Check if an overnight shift from yesterday is still open past midnight.
  const yesterdayRow = hours.find((h) => h.dayOfWeek === yesterday && !h.isClosed);
  if (yesterdayRow?.crossesMidnight) {
    const closeMin = parseMinutes(yesterdayRow.closeTime);
    if (minutes < closeMin) {
      return {
        isOpen: true,
        label: 'Open',
        detail: `Open late · Closes ${yesterdayRow.closeTime} IST`,
      };
    }
  }

  const todayRow = hours.find((h) => h.dayOfWeek === dayOfWeek);
  if (todayRow && !todayRow.isClosed) {
    const openMin = parseMinutes(todayRow.openTime);
    const closeMin = parseMinutes(todayRow.closeTime);

    if (todayRow.openTime === '00:00' && todayRow.closeTime === '23:59') {
      return { isOpen: true, label: 'Open 24/7', detail: 'Always open' };
    }

    if (todayRow.crossesMidnight) {
      if (minutes >= openMin) {
        return {
          isOpen: true,
          label: 'Open',
          detail: `Open late · Closes ${todayRow.closeTime} IST`,
        };
      }
      return {
        isOpen: false,
        label: 'Closed',
        detail: `Opens ${todayRow.openTime} IST`,
      };
    }

    if (minutes >= openMin && minutes < closeMin) {
      return {
        isOpen: true,
        label: 'Open',
        detail: `Closes ${todayRow.closeTime} IST`,
      };
    }

    if (minutes < openMin) {
      return {
        isOpen: false,
        label: 'Closed',
        detail: `Opens ${todayRow.openTime} IST`,
      };
    }
  }

  // Look ahead for next active day to give helpful guidance.
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = (dayOfWeek + offset) % 7;
    const nextRow = hours.find((h) => h.dayOfWeek === nextDay && !h.isClosed);
    if (nextRow) {
      const dayLabel = offset === 1 ? 'tomorrow' : DAY_NAMES[nextDay];
      return {
        isOpen: false,
        label: 'Closed',
        detail: `Opens ${dayLabel} ${nextRow.openTime}`,
      };
    }
  }

  return { isOpen: false, label: 'Closed', detail: 'Temporarily closed' };
}

export function formatPriceRange(place: Place): string {
  const prices = place.items.filter((item) => item.isAvailable).map((item) => item.priceInr);
  if (prices.length > 0) {
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `Rs. ${min}` : `Rs. ${min} - Rs. ${max}`;
  }
  if (place.avgCostForTwo !== null && place.avgCostForTwo > 0) {
    return `~Rs. ${place.avgCostForTwo} for 2`;
  }
  return 'Free entry';
}

function makeWeekHours(
  days: number[],
  openTime: string,
  closeTime: string,
  crossesMidnight: boolean,
  prefix: string,
): PlaceHour[] {
  return days.map((dayOfWeek) => ({
    id: `${prefix}-day-${dayOfWeek}`,
    dayOfWeek,
    openTime,
    closeTime,
    isClosed: false,
    crossesMidnight,
  }));
}

export const mockPlaces: Place[] = [
  {
    id: 'place-bh1-nescafe',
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
    status: 'approved',
    hours: makeWeekHours([0, 1, 2, 3, 4, 5, 6], '18:00', '03:30', true, 'bh1'),
    items: [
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
        title: '3 AM Contest Fuel',
        content:
          'Every CodeChef/ICPC practice sprint ends at BH-1 Nescafe. Ask for extra butter on the bun maska.',
        era: 'Batch 2024',
        authorHandle: '@iiita_student',
        upvotes: 29,
      },
    ],
  },
  {
    id: 'place-jhalwa-chai',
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
    status: 'approved',
    hours: makeWeekHours([1, 2, 3, 4, 5, 6], '06:30', '22:00', false, 'jhalwa-chai'),
    items: [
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
      {
        id: 'item-jhalwa-kachori',
        name: 'Kachori Sabzi Plate',
        priceInr: 35,
        category: 'snacks',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
    ],
    lores: [
      {
        id: 'lore-chai-1',
        title: 'Fresh Batch at 5 PM',
        content:
          'Wait five minutes past 5 PM for the sizzling evening samosa batch straight from the kadhai.',
        era: 'Alumni Tip',
        authorHandle: '@chai_scout',
        upvotes: 18,
      },
    ],
  },
  {
    id: 'place-jhalwa-paratha',
    slug: 'jhalwa-gate-paratha-point',
    name: 'Saraswati Gate Paratha & Lassi Point',
    description:
      'Pocket-friendly stuffed parathas, curd, and chilled lassi five minutes from the main gate.',
    category: 'food',
    zone: 'Jhalwa',
    latitude: 25.4321,
    longitude: 81.7726,
    address: 'Opposite Saraswati Gate Lane, Jhalwa',
    avgCostForTwo: 130,
    isLateNight: true,
    status: 'approved',
    hours: makeWeekHours([0, 1, 2, 3, 4, 5, 6], '11:00', '01:00', true, 'paratha'),
    items: [
      {
        id: 'item-paratha-aloo',
        name: 'Aloo Pyaz Tandoori Paratha',
        priceInr: 40,
        category: 'meals',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-paratha-paneer',
        name: 'Paneer Paratha with Curd',
        priceInr: 65,
        category: 'meals',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-paratha-lassi',
        name: 'Sweet Kulhad Lassi',
        priceInr: 35,
        category: 'beverages',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
    ],
    lores: [
      {
        id: 'lore-paratha-1',
        title: 'Mess-Skip Saviour',
        content: 'Two Aloo Parathas + curd keeps you under Rs. 100 on Sundays.',
        era: 'Batch 2025',
        authorHandle: '@jhalwa_foodie',
        upvotes: 14,
      },
    ],
  },
  {
    id: 'place-sac-cafeteria',
    slug: 'sac-cold-coffee-cafeteria',
    name: 'SAC Pavilion & Cold Coffee Counter',
    description:
      'Campus snack counter near the Student Activity Centre for quick sandwiches and shakes between classes.',
    category: 'food',
    zone: 'IIITA Campus',
    latitude: 25.4297,
    longitude: 81.7704,
    address: 'Student Activity Centre, IIIT Allahabad',
    avgCostForTwo: 150,
    isLateNight: false,
    status: 'approved',
    hours: makeWeekHours([1, 2, 3, 4, 5, 6], '09:00', '21:30', false, 'sac'),
    items: [
      {
        id: 'item-sac-sandwich',
        name: 'Grilled Cheese Corn Sandwich',
        priceInr: 60,
        category: 'snacks',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-sac-shake',
        name: 'Oreo Thick Shake',
        priceInr: 70,
        category: 'beverages',
        isVeg: true,
        isPopular: true,
        isAvailable: true,
      },
      {
        id: 'item-sac-poha',
        name: 'Masala Poha Bowl',
        priceInr: 35,
        category: 'breakfast',
        isVeg: true,
        isPopular: false,
        isAvailable: true,
      },
    ],
    lores: [
      {
        id: 'lore-sac-1',
        title: 'Between-Labs Pitstop',
        content: 'Fastest spot to grab breakfast before an 8:30 AM CC-3 lab.',
        era: 'Batch 2026',
        authorHandle: '@fresher_guide',
        upvotes: 11,
      },
    ],
  },
  {
    id: 'place-saraswati-med',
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
    status: 'approved',
    hours: makeWeekHours([0, 1, 2, 3, 4, 5, 6], '08:00', '01:00', true, 'saraswati-med'),
    items: [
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
  },
  {
    id: 'place-central-library',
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
    status: 'approved',
    hours: makeWeekHours([1, 2, 3, 4, 5], '08:00', '02:00', true, 'library'),
    items: [],
    lores: [
      {
        id: 'lore-lib-1',
        title: 'East Wall Sockets',
        content:
          'Power sockets line the east wall of the Night Reading Room — arrive before 9 PM in exam week.',
        era: 'Senior Note',
        authorHandle: '@ananya_sen',
        upvotes: 22,
      },
    ],
  },
  {
    id: 'place-muktaangan',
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
    status: 'approved',
    hours: makeWeekHours([0, 1, 2, 3, 4, 5, 6], '00:00', '23:59', false, 'muktaangan'),
    items: [],
    lores: [
      {
        id: 'lore-oat-1',
        title: 'Effervescence Central',
        content:
          'Grab the upper concrete steps early during Effervescence pro-nights for the best view.',
        era: 'Campus Classic',
        authorHandle: '@effe_crew',
        upvotes: 31,
      },
    ],
  },
  {
    id: 'place-lhc',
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
    status: 'approved',
    hours: makeWeekHours([1, 2, 3, 4, 5], '08:00', '21:00', false, 'lhc'),
    items: [],
  },
  {
    id: 'place-health-centre',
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
    status: 'approved',
    hours: makeWeekHours([0, 1, 2, 3, 4, 5, 6], '00:00', '23:59', false, 'health'),
    items: [],
  },
];
