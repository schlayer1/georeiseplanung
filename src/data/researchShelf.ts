import { BudgetCategory } from '../types/trip';

export interface CuratedResource {
  id: string;
  title: string;
  provider: string;
  url: string;
  category: BudgetCategory | 'destination';
  grade6Tip: string;
  checklistPrompt: string;
}

export const CURATED_RESEARCH_LINKS: CuratedResource[] = [
  {
    id: 'db-navigator',
    title: 'Zugverbindungen & Sparpreise suchen',
    provider: 'Deutsche Bahn (bahn.de)',
    url: 'https://www.bahn.de/',
    category: 'travel_main',
    grade6Tip: 'Wähle als Reisende 2 Erwachsene + 2 Kinder (mit Alter) und suche Hin- UND Rückfahrt.',
    checklistPrompt: 'Preis für alle 4 Personen zusammen notieren',
  },
  {
    id: 'google-flights',
    title: 'Flugpreise vergleichen',
    provider: 'Google Flights',
    url: 'https://www.google.com/travel/flights',
    category: 'travel_main',
    grade6Tip: 'Achte darauf, ob Gepäck extra kostet! Stelle oben genau 4 Passagiere und 3 Wochen Reisedauer ein.',
    checklistPrompt: 'Flughafen-Transfer und Gepäckgebühr nicht vergessen',
  },
  {
    id: 'rome2rio',
    title: 'Wie komme ich von A nach B?',
    provider: 'Rome2Rio',
    url: 'https://www.rome2rio.com/de/',
    category: 'local_transport',
    grade6Tip: 'Zeigt dir weltweit, welche Züge, Busse, Fähren oder Flüge es zwischen zwei Orten gibt – samt grober Fahrzeit.',
    checklistPrompt: 'Fahrzeit zwischen Etappen prüfen (nicht 14 Stunden am Stück ohne Pause!)',
  },
  {
    id: 'djh-hostels',
    title: 'Jugendherbergen & Familienzimmer',
    provider: 'Jugendherbergen (DJH) / Hostelling',
    url: 'https://www.jugendherberge.de/',
    category: 'accommodation',
    grade6Tip: 'Oft günstig für 4 Personen (4-Bett-Zimmer) und manchmal ist Frühstück schon inklusive.',
    checklistPrompt: 'Immer prüfen: Preis pro Person oder pro Zimmer für alle 4?',
  },
  {
    id: 'booking-stays',
    title: 'Ferienwohnungen & Hotels vergleichen',
    provider: 'Booking.com',
    url: 'https://www.booking.com/',
    category: 'accommodation',
    grade6Tip: 'Gib „2 Erwachsene, 2 Kinder“ und genau deine Nächte ein. Eine Ferienwohnung mit Küche spart Geld beim Essen!',
    checklistPrompt: 'Gesamtpreis für alle Nächte prüfen, nicht nur den Preis pro Nacht',
  },
  {
    id: 'klima-reisezeit',
    title: 'Klima & beste Reisezeit prüfen',
    provider: 'Klimatabellen (wetter.de / Klexikon)',
    url: 'https://klexikon.zum.de/wiki/Kategorie:Geografie',
    category: 'destination',
    grade6Tip: 'Im Geografie-Unterricht zählt Realismus: Regnet es dort im Juli jeden Tag oder hat es 40 °C?',
    checklistPrompt: 'Passt eure geplante Kleidung und Aktivität zum Klima?',
  },
  {
    id: 'auswaertiges-amt',
    title: 'Reisehinweise & Visum / Pass checken',
    provider: 'Auswärtiges Amt',
    url: 'https://www.auswaertiges-amt.de/de/ReiseUndSicherheit/reise-und-sicherheitshinweise',
    category: 'destination',
    grade6Tip: 'Für manche Länder außerhalb Europas braucht man einen Reisepass oder ein Visum (kostet manchmal Gebühren).',
    checklistPrompt: 'Ist das Reiseziel sicher und für Familien erreichbar?',
  },
  {
    id: 'open-street-map',
    title: 'Entfernungen & Sehenswürdigkeiten',
    provider: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org/',
    category: 'activities',
    grade6Tip: 'Schau dir Stadtviertel, Parks, Strände und Museen direkt auf der Karte an.',
    checklistPrompt: 'Liegen eure Tages-Unternehmungen nah beieinander?',
  },
  {
    id: 'numbeo-food',
    title: 'Essenspreise im Zielland abschätzen',
    provider: 'Numbeo Lebenshaltungskosten',
    url: 'https://de.numbeo.com/lebenshaltungskosten/',
    category: 'food',
    grade6Tip: 'In Norwegen oder der Schweiz ist Essen viel teurer als in Polen, Spanien oder Thailand. Vergleiche Supermarkt & Restaurant!',
    checklistPrompt: 'Tagesbudget pro Person × 4 Personen × 21 Tage berechnen',
  },
  {
    id: 'ezb-waehrung',
    title: 'Fremdwährung in Euro umrechnen',
    provider: 'Finanzen.net Währungsrechner',
    url: 'https://www.finanzen.net/waehrungsrechner',
    category: 'buffer',
    grade6Tip: 'Nicht jedes Land hat den Euro (z. B. Schwedische Kronen, US-Dollar, Yen). Rechne Preise immer sauber in € um!',
    checklistPrompt: 'Originalpreis in Notiz festhalten und Euro-Betrag eintragen',
  },
];

export interface QuickPlacePreset {
  name: string;
  country: string;
  lat: number;
  lng: number;
}

/**
 * Sofort verfügbare Offline-Referenzorte für die Karten-Suche (Klasse 6 Geografie),
 * falls das Schul-WLAN die OpenStreetMap-Nominatim-Suche drosselt.
 */
export const OFFLINE_PLACE_PRESETS: QuickPlacePreset[] = [
  { name: 'Kahla (Start)', country: 'Deutschland', lat: 50.8012, lng: 11.5882 },
  { name: 'Jena', country: 'Deutschland', lat: 50.9271, lng: 11.5892 },
  { name: 'Erfurt', country: 'Deutschland', lat: 50.9848, lng: 11.0299 },
  { name: 'Berlin', country: 'Deutschland', lat: 52.52, lng: 13.405 },
  { name: 'München', country: 'Deutschland', lat: 48.1351, lng: 11.582 },
  { name: 'Hamburg', country: 'Deutschland', lat: 53.5511, lng: 9.9937 },
  { name: 'Frankfurt am Main', country: 'Deutschland', lat: 50.1109, lng: 8.6821 },
  { name: 'Paris', country: 'Frankreich', lat: 48.8566, lng: 2.3522 },
  { name: 'London', country: 'Großbritannien', lat: 51.5072, lng: -0.1276 },
  { name: 'Edinburgh', country: 'Großbritannien', lat: 55.9533, lng: -3.1883 },
  { name: 'Rom', country: 'Italien', lat: 41.9028, lng: 12.4964 },
  { name: 'Venedig', country: 'Italien', lat: 45.4408, lng: 12.3155 },
  { name: 'Neapel', country: 'Italien', lat: 40.8518, lng: 14.2681 },
  { name: 'Barcelona', country: 'Spanien', lat: 41.3874, lng: 2.1686 },
  { name: 'Madrid', country: 'Spanien', lat: 40.4168, lng: -3.7038 },
  { name: 'Lissabon', country: 'Portugal', lat: 38.7223, lng: -9.1393 },
  { name: 'Athen', country: 'Griechenland', lat: 37.9838, lng: 23.7275 },
  { name: 'Oslo', country: 'Norwegen', lat: 59.9139, lng: 10.7522 },
  { name: 'Bergen', country: 'Norwegen', lat: 60.3913, lng: 5.3221 },
  { name: 'Stockholm', country: 'Schweden', lat: 59.3293, lng: 18.0686 },
  { name: 'Kopenhagen', country: 'Dänemark', lat: 55.6761, lng: 12.5683 },
  { name: 'Reykjavík', country: 'Island', lat: 64.1466, lng: -21.9426 },
  { name: 'Prag', country: 'Tschechien', lat: 50.0755, lng: 14.4378 },
  { name: 'Wien', country: 'Österreich', lat: 48.2082, lng: 16.3738 },
  { name: 'Zürich', country: 'Schweiz', lat: 47.3769, lng: 8.5417 },
  { name: 'Amsterdam', country: 'Niederlande', lat: 52.3676, lng: 4.9041 },
  { name: 'Dubrovnik', country: 'Kroatien', lat: 42.6507, lng: 18.0944 },
  { name: 'New York', country: 'USA', lat: 40.7128, lng: -74.006 },
  { name: 'San Francisco', country: 'USA', lat: 37.7749, lng: -122.4194 },
  { name: 'Vancouver', country: 'Kanada', lat: 49.2827, lng: -123.1207 },
  { name: 'Tokio', country: 'Japan', lat: 35.6762, lng: 139.6503 },
  { name: 'Kyoto', country: 'Japan', lat: 35.0116, lng: 135.7681 },
  { name: 'Bangkok', country: 'Thailand', lat: 13.7563, lng: 100.5018 },
  { name: 'Kairo', country: 'Ägypten', lat: 30.0444, lng: 31.2357 },
  { name: 'Kapstadt', country: 'Südafrika', lat: -33.9249, lng: 18.4241 },
  { name: 'Sydney', country: 'Australien', lat: -33.8688, lng: 151.2093 },
];

export interface PriceCompassRow {
  area: string;
  examples: string;
  typicalRange: string;
  grade6Note: string;
}

/**
 * Größenordnungs-Kompass für Klasse 6: hilft beim Einschätzen, ob ein recherchierter
 * Preis realistisch ist (auch nützlich, wenn Buchungsportale im Schul-WLAN blockiert sind).
 */
export const PRICE_COMPASS_ROWS: PriceCompassRow[] = [
  {
    area: 'An- & Abreise (pro Person, hin & zurück)',
    examples: 'ICE-Sparpreis Deutschland · Europa-Flug · Fernstrecke (USA/Asien)',
    typicalRange: '60–180 € · 120–380 € · 650–1.250 €',
    grade6Note: 'Immer mal 4 Personen rechnen und Gepäckkosten beim Flug mitprüfen!',
  },
  {
    area: 'Unterkunft (alle 4 zusammen, pro Nacht)',
    examples: 'Campingplatz · Jugendherberge (4-Bett) · Ferienwohnung · Mittelklasse-Hotel',
    typicalRange: '35–70 € · 95–170 € · 110–220 € · 160–320 €',
    grade6Note: '20 Nächte × Preis pro Nacht! Ferienwohnungen mit Küche sparen Geld beim Essen.',
  },
  {
    area: 'Verpflegung (pro Person & Tag)',
    examples: 'Selbst kochen + Picknick · Mix aus Supermarkt & Imbiss · Täglich Restaurant',
    typicalRange: '10–16 € · 18–30 € · 40–65 €',
    grade6Note: 'Bei 4 Personen × 21 Tagen (= 84 Personentage) macht das 1.000 € bis 3.000 € aus!',
  },
  {
    area: 'Transport vor Ort (für alle 4, pro Woche)',
    examples: 'Stadt-ÖPNV Wochenkarte · Regionalzüge · Mietwagen inkl. Sprit',
    typicalRange: '60–140 € · 120–260 € · 280–520 €',
    grade6Note: 'Familien- oder Kindertickets sind im Nahverkehr oft stark ermäßigt.',
  },
  {
    area: 'Unternehmungen & Eintritte (pro Person)',
    examples: 'Strand / Wanderung · Museum / Burg · Bootstour / Freizeitpark',
    typicalRange: '0 € · 6–18 € · 25–75 €',
    grade6Note: 'Teure Parks mit kostenlosen Naturtagen abwechseln hält das Budget im Gleichgewicht.',
  },
];

export interface CurrencyPreset {
  code: string;
  label: string;
  eurPerUnit: number;
}

export const CURRENCY_PRESETS: CurrencyPreset[] = [
  { code: 'USD', label: 'US-Dollar (USD)', eurPerUnit: 0.92 },
  { code: 'GBP', label: 'Britisches Pfund (GBP)', eurPerUnit: 1.18 },
  { code: 'CHF', label: 'Schweizer Franken (CHF)', eurPerUnit: 1.05 },
  { code: 'SEK', label: 'Schwedische Krone (SEK)', eurPerUnit: 0.088 },
  { code: 'NOK', label: 'Norwegische Krone (NOK)', eurPerUnit: 0.085 },
  { code: 'DKK', label: 'Dänische Krone (DKK)', eurPerUnit: 0.134 },
  { code: 'JPY', label: 'Japanischer Yen (JPY)', eurPerUnit: 0.0062 },
  { code: 'THB', label: 'Thailändischer Baht (THB)', eurPerUnit: 0.027 },
];

