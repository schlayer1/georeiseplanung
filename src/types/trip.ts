export const TRIP_CONSTRAINTS = {
  MAX_BUDGET_EUR: 15000,
  PERSON_COUNT: 4,
  TOTAL_DAYS: 21,
  TOTAL_NIGHTS: 20,
  TOTAL_WEEKS: 3,
} as const;

export interface ClassTripConfig {
  maxBudgetEur: number;
  totalDays: number;
  personCount: number;
  updatedAt?: string;
}

export interface SchoolClassConfig extends ClassTripConfig {
  id: string;
  name: string;
  createdAt?: string;
}

export const DEFAULT_CLASS_NAMES = ['6a', '6b', '6c'] as const;

export const DEFAULT_CLASS_CONFIG: ClassTripConfig = {
  maxBudgetEur: TRIP_CONSTRAINTS.MAX_BUDGET_EUR,
  totalDays: TRIP_CONSTRAINTS.TOTAL_DAYS,
  personCount: TRIP_CONSTRAINTS.PERSON_COUNT,
};

export function normalizeClassId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24);
}

export function createDefaultClassesList(): SchoolClassConfig[] {
  const nowIso = new Date().toISOString();
  return DEFAULT_CLASS_NAMES.map((name) => ({
    id: normalizeClassId(name),
    name,
    maxBudgetEur: DEFAULT_CLASS_CONFIG.maxBudgetEur,
    totalDays: DEFAULT_CLASS_CONFIG.totalDays,
    personCount: DEFAULT_CLASS_CONFIG.personCount,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function formatDurationLabel(totalDays: number): string {
  if (totalDays % 7 === 0) {
    const weeks = totalDays / 7;
    return `${weeks} ${weeks === 1 ? 'Woche' : 'Wochen'} (${totalDays} Tage)`;
  }
  return `${totalDays} Tage`;
}

export type TransportMode = 'plane' | 'train' | 'car_bus' | 'ferry' | 'bike_walk' | 'start';

export type BudgetCategory =
  | 'travel_main'
  | 'local_transport'
  | 'accommodation'
  | 'food'
  | 'activities'
  | 'buffer';

export type DayType =
  | 'Anreisetag'
  | 'Stadterkundung'
  | 'Natur & Ausflug'
  | 'Strand & Ruhetag'
  | 'Reisetag'
  | 'Abreisetag';

export const DAY_TYPE_OPTIONS: DayType[] = [
  'Anreisetag',
  'Stadterkundung',
  'Natur & Ausflug',
  'Strand & Ruhetag',
  'Reisetag',
  'Abreisetag',
];

export interface GeoProfile {
  continent: string;
  countryAndCapital: string;
  climateAndWeather: string;
  language: string;
  currency: string;
  timeZoneDiff: string;
}

export interface TripStop {
  id: string;
  order: number;
  name: string;
  country: string;
  lat: number;
  lng: number;
  arrivalDay: number;
  departureDay: number;
  transportFromPrev: TransportMode;
  transportNote: string;
  stayName: string;
}

export interface DayActivity {
  id: string;
  title: string;
  timeOfDay: 'Vormittag' | 'Nachmittag' | 'Abend' | 'Ganztags';
  notes: string;
  estimatedCostEur?: number;
}

export interface TripDay {
  dayNumber: number;
  stopId?: string;
  dayType?: DayType;
  accommodation: string;
  transportNote: string;
  activities: DayActivity[];
  dayNote: string;
}

export interface BudgetItem {
  id: string;
  title: string;
  category: BudgetCategory;
  unitPrice: number;
  quantity: number;
  quantityUnit: string;
  sourceNote: string;
  sourceUrl?: string;
  linkedDay?: number;
  createdAt: string;
}

export interface ResearchCard {
  id: string;
  title: string;
  category: BudgetCategory | 'destination';
  sourceUrl: string;
  estimatedPriceEur?: number;
  pricePerUnitNote: string;
  notes: string;
  assignedDay?: number;
  addedToBudget: boolean;
  addedToPlanner?: boolean;
  createdAt: string;
}

export interface TripProject {
  id: string;
  studentCode: string;
  studentName: string;
  partnerName?: string;
  className: string;
  groupMembers: string;
  tripTitle: string;
  startOrigin: string;
  travelSeason: string;
  motivation: string;
  geoProfile?: GeoProfile;
  teacherFeedback?: string;
  teacherFeedbackAt?: string;
  stops: TripStop[];
  days: TripDay[];
  budgetItems: BudgetItem[];
  researchCards: ResearchCard[];
  ownerUid?: string;
  createdAt?: string;
  updatedAt: string;
}

export const EMPTY_GEO_PROFILE: GeoProfile = {
  continent: '',
  countryAndCapital: '',
  climateAndWeather: '',
  language: '',
  currency: '',
  timeZoneDiff: '',
};

export const BUDGET_CATEGORY_META: Record<
  BudgetCategory,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgSoft: string;
    border: string;
    tip: string;
  }
> = {
  travel_main: {
    label: 'An- & Abreise (Hin & Zurück)',
    shortLabel: 'An-/Abreise',
    color: '#0B7BA7',
    bgSoft: 'bg-[#E6F4F8]',
    border: 'border-[#0B7BA7]/25',
    tip: 'Flüge, Fernzüge, Fähren oder Benzin/Maut für alle 4 Personen – Hin- UND Rückreise beachten!',
  },
  local_transport: {
    label: 'Transport vor Ort',
    shortLabel: 'Vor Ort',
    color: '#006185',
    bgSoft: 'bg-[#EDF4FF]',
    border: 'border-[#006185]/20',
    tip: 'ÖPNV-Wochentickets, Mietwagen, Transfers, Regionalbahnen oder Fahrradverleih.',
  },
  accommodation: {
    label: 'Unterkunft (20 Nächte)',
    shortLabel: 'Unterkunft',
    color: '#00A896',
    bgSoft: 'bg-[#E6FAF7]',
    border: 'border-[#00A896]/25',
    tip: 'Jugendherberge, Ferienwohnung, Campingplatz oder Hotel – pro Nacht × Anzahl Nächte rechnen.',
  },
  food: {
    label: 'Verpflegung (Essen & Trinken)',
    shortLabel: 'Verpflegung',
    color: '#F39200',
    bgSoft: 'bg-[#FEF7EE]',
    border: 'border-[#F39200]/30',
    tip: 'Realistisch für 4 Personen an 21 Tagen: z. B. Supermarkt-Einkäufe + gelegentliche Restaurants.',
  },
  activities: {
    label: 'Unternehmungen & Eintritte',
    shortLabel: 'Aktivitäten',
    color: '#2C3E50',
    bgSoft: 'bg-slate-100',
    border: 'border-slate-300',
    tip: 'Museen, Nationalparks, Bootstouren, Freizeitparks, Stadtführungen (Kinder- vs. Erwachsenenpreise!).',
  },
  buffer: {
    label: 'Notfall- & Taschengeld-Puffer',
    shortLabel: 'Puffer',
    color: '#6F787F',
    bgSoft: 'bg-slate-50',
    border: 'border-slate-200',
    tip: 'Für unerwartete Ausgaben (Arzt, Regen-Alternative, Trinkgeld, Souvenirs). Empfohlen: mindestens 500 €.',
  },
};

export const TRANSPORT_MODE_META: Record<
  TransportMode,
  { label: string; color: string; dashArray?: string }
> = {
  start: { label: 'Startpunkt', color: '#091D2E' },
  plane: { label: 'Flugzeug', color: '#0B7BA7', dashArray: '8 6' },
  train: { label: 'Zug / Bahn', color: '#00A896' },
  car_bus: { label: 'Auto / Bus / Camper', color: '#F39200' },
  ferry: { label: 'Fähre / Schiff', color: '#006185', dashArray: '4 6' },
  bike_walk: { label: 'Fahrrad / Zu Fuß', color: '#2C3E50', dashArray: '2 5' },
};
