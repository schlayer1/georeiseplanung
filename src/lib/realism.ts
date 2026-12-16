import {
  BudgetCategory,
  BUDGET_CATEGORY_META,
  TRIP_CONSTRAINTS,
  TripProject,
  TripStop,
} from '../types/trip';

export type CheckSeverity = 'pass' | 'warn' | 'fail' | 'info';

export interface RealismCheckItem {
  id: string;
  title: string;
  severity: CheckSeverity;
  detail: string;
  hintQuestion: string;
}

export interface BudgetSummary {
  totalSpent: number;
  remaining: number;
  percentUsed: number;
  perPerson: number;
  perDay: number;
  byCategory: Record<BudgetCategory, number>;
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function calculateTotalRouteKm(stops: TripStop[]): number {
  const sorted = [...stops].sort((a, b) => a.order - b.order);
  let sum = 0;
  for (let i = 1; i < sorted.length; i++) {
    sum += haversineDistanceKm(
      sorted[i - 1].lat,
      sorted[i - 1].lng,
      sorted[i].lat,
      sorted[i].lng
    );
  }
  return sum;
}

export function calculateBudgetSummary(project: TripProject): BudgetSummary {
  const byCategory: Record<BudgetCategory, number> = {
    travel_main: 0,
    local_transport: 0,
    accommodation: 0,
    food: 0,
    activities: 0,
    buffer: 0,
  };

  for (const item of project.budgetItems) {
    const lineTotal =
      Math.max(0, Number(item.unitPrice) || 0) * Math.max(0, Number(item.quantity) || 0);
    byCategory[item.category] += lineTotal;
  }

  const totalSpent = Object.values(byCategory).reduce((acc, v) => acc + v, 0);
  const remaining = TRIP_CONSTRAINTS.MAX_BUDGET_EUR - totalSpent;
  const percentUsed = (totalSpent / TRIP_CONSTRAINTS.MAX_BUDGET_EUR) * 100;

  return {
    totalSpent,
    remaining,
    percentUsed,
    perPerson: totalSpent / TRIP_CONSTRAINTS.PERSON_COUNT,
    perDay: totalSpent / TRIP_CONSTRAINTS.TOTAL_DAYS,
    byCategory,
  };
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Didaktischer Realismus-Check: Bewertet Vollständigkeit und Plausibilität
 * (inkl. Geografie-Steckbrief und Entfernungs-/Verkehrsmittel-Logik),
 * liefert gezielte Denkfragen für Klasse 6, ohne selbst Inhalte zu erfinden.
 */
export function evaluateRealism(project: TripProject): {
  checks: RealismCheckItem[];
  scorePercent: number;
  statusTone: 'healthy' | 'attention' | 'failed';
  statusLabel: string;
} {
  const summary = calculateBudgetSummary(project);
  const checks: RealismCheckItem[] = [];

  // 1. Budget-Grenze (15.000 €)
  if (summary.totalSpent === 0) {
    checks.push({
      id: 'budget-limit',
      title: '15.000 €-Budget einhalten',
      severity: 'info',
      detail: 'Du hast noch keine Kosten im Kassenbuch eingetragen.',
      hintQuestion: 'Welche großen Kostenblöcke fallen zuerst an (Flug/Zug, Unterkunft)?',
    });
  } else if (summary.remaining < 0) {
    checks.push({
      id: 'budget-limit',
      title: '15.000 €-Budget einhalten',
      severity: 'fail',
      detail: `Budget um ${formatEur(Math.abs(summary.remaining))} überschritten!`,
      hintQuestion:
        'Wo könnt ihr realistisch sparen (z. B. Jugendherberge statt Hotel, Picknick statt Restaurant)?',
    });
  } else {
    checks.push({
      id: 'budget-limit',
      title: '15.000 €-Budget einhalten',
      severity: 'pass',
      detail: `${formatEur(summary.totalSpent)} verplant · ${formatEur(summary.remaining)} Restbudget.`,
      hintQuestion: 'Bleibt euer Budget auch bei kleinen Preisänderungen stabil?',
    });
  }

  // 2. Geografie-Steckbrief
  const geo = project.geoProfile;
  const filledGeoCount = geo
    ? [
        geo.continent,
        geo.countryAndCapital,
        geo.climateAndWeather,
        geo.language,
        geo.currency,
        geo.timeZoneDiff,
      ].filter((v) => v && v.trim().length > 0).length
    : 0;
  if (filledGeoCount === 0) {
    checks.push({
      id: 'geo-profile',
      title: 'Geografie-Steckbrief des Reiseziels',
      severity: 'warn',
      detail: 'Kontinent, Klima, Sprache und Währung noch nicht ausgefüllt.',
      hintQuestion:
        'Wie ist das Wetter in eurer Reisezeit und mit welcher Währung bezahlt man dort?',
    });
  } else if (filledGeoCount < 4) {
    checks.push({
      id: 'geo-profile',
      title: 'Geografie-Steckbrief des Reiseziels',
      severity: 'warn',
      detail: `${filledGeoCount} von 6 Geografie-Feldern ausgefüllt.`,
      hintQuestion: 'Schaut bei Klexikon oder im Atlas nach Klima, Währung und Zeitzone!',
    });
  } else {
    checks.push({
      id: 'geo-profile',
      title: 'Geografie-Steckbrief des Reiseziels',
      severity: 'pass',
      detail: `${filledGeoCount}/6 Geografie-Angaben dokumentiert (${geo?.continent || 'Ziel'}).`,
      hintQuestion: 'Passt eure geplante Kleidung und Ausrüstung zur Klimazone?',
    });
  }

  // 3. Reiseziele auf der Karte
  const sortedStops = [...project.stops].sort((a, b) => a.order - b.order);
  const nonStartStops = sortedStops.filter((s) => s.transportFromPrev !== 'start');
  if (sortedStops.length === 0) {
    checks.push({
      id: 'stops',
      title: 'Reiseziel & Etappen festlegen',
      severity: 'fail',
      detail: 'Noch keine Station auf der Karte markiert.',
      hintQuestion: 'Wo startet eure Reise und welches Ziel (oder welche Ziele) wollt ihr besuchen?',
    });
  } else if (nonStartStops.length === 0 && sortedStops.length === 1) {
    checks.push({
      id: 'stops',
      title: 'Reiseziel & Etappen festlegen',
      severity: 'warn',
      detail: 'Bisher ist erst 1 Punkt eingetragen (Startpunkt oder Ziel).',
      hintQuestion: 'Fehlt noch der Startort oder eine weitere Reisestation auf eurer Route?',
    });
  } else {
    checks.push({
      id: 'stops',
      title: 'Reiseziel & Etappen festlegen',
      severity: 'pass',
      detail: `${sortedStops.length} Stationen (${calculateTotalRouteKm(sortedStops).toLocaleString('de-DE')} km Luftlinie) verknüpft.`,
      hintQuestion: 'Sind die Entfernungen zwischen den Stationen in der Zeit gut machbar?',
    });
  }

  // 4. Entfernungs- & Verkehrsmittel-Plausibilität
  if (sortedStops.length >= 2) {
    const issues: string[] = [];
    for (let i = 1; i < sortedStops.length; i++) {
      const prev = sortedStops[i - 1];
      const curr = sortedStops[i];
      const dist = haversineDistanceKm(prev.lat, prev.lng, curr.lat, curr.lng);
      const mode = curr.transportFromPrev;

      if (mode === 'bike_walk' && dist > 150) {
        issues.push(
          `${prev.name} → ${curr.name} (${dist.toLocaleString('de-DE')} km mit Fahrrad/zu Fuß)`
        );
      } else if ((mode === 'car_bus' || mode === 'train') && dist > 3500) {
        issues.push(
          `${prev.name} → ${curr.name} (${dist.toLocaleString('de-DE')} km per Bahn/Auto – Ozean oder Fernstrecke?)`
        );
      } else if (mode === 'plane' && dist > 0 && dist < 180) {
        issues.push(
          `${prev.name} → ${curr.name} (nur ${dist} km per Flugzeug – Zug/Bus meist sinnvoller)`
        );
      }
    }

    if (issues.length > 0) {
      checks.push({
        id: 'transport-realism',
        title: 'Verkehrsmittel & Entfernung realistisch?',
        severity: 'warn',
        detail: `Auffällige Etappe: ${issues[0]}${issues.length > 1 ? ` (+${issues.length - 1} weitere)` : ''}.`,
        hintQuestion:
          'Passt euer gewähltes Verkehrsmittel wirklich zur Entfernung und gibt es eine Land-/Seeverbindung?',
      });
    } else {
      checks.push({
        id: 'transport-realism',
        title: 'Verkehrsmittel & Entfernung realistisch?',
        severity: 'pass',
        detail: 'Alle Etappen-Entfernungen passen plausibel zum gewählten Verkehrsmittel.',
        hintQuestion: 'Habt ihr ausreichend Zeit für Umstiege oder Fährüberfahrten eingeplant?',
      });
    }
  }

  // 5. An- und Abreise
  const mainTravelItems = project.budgetItems.filter((b) => b.category === 'travel_main');
  const day1HasTransport = Boolean(project.days[0]?.transportNote.trim());
  const day21HasTransport = Boolean(project.days[20]?.transportNote.trim());
  if (summary.byCategory.travel_main === 0) {
    checks.push({
      id: 'travel-main',
      title: 'An- & Abreise für 4 Personen',
      severity: 'fail',
      detail: '0 € in der Kategorie „An- & Abreise“ eingetragen.',
      hintQuestion:
        'Wie kommt ihr hin UND wieder zurück? Habt ihr die Tickets für alle 4 Personen gerechnet?',
    });
  } else if (mainTravelItems.length === 1 && !day21HasTransport) {
    checks.push({
      id: 'travel-main',
      title: 'An- & Abreise für 4 Personen',
      severity: 'warn',
      detail: 'Anreise eingetragen, aber Tag 21 hat noch keinen Rückreise-Vermerk.',
      hintQuestion: 'Ist im Preis wirklich die Rückfahrt/der Rückflug am 21. Tag schon enthalten?',
    });
  } else {
    checks.push({
      id: 'travel-main',
      title: 'An- & Abreise für 4 Personen',
      severity: 'pass',
      detail: `${formatEur(summary.byCategory.travel_main)} für Hauptverkehrsmittel eingeplant.${
        day1HasTransport && day21HasTransport ? ' (Tag 1 & 21 vermerkt)' : ''
      }`,
      hintQuestion: 'Kommt ihr rechtzeitig vom Bahnhof/Flughafen zur ersten Unterkunft?',
    });
  }

  // 6. Unterkunft für 3 Wochen (20 Nächte / 21 Tage)
  const daysWithAccommodation = project.days.filter(
    (d) => d.dayNumber < 21 && d.accommodation.trim().length > 0
  ).length;
  if (summary.byCategory.accommodation === 0) {
    checks.push({
      id: 'accommodation',
      title: 'Unterkunft für 20 Nächte',
      severity: 'fail',
      detail: 'Noch keine Übernachtungskosten eingetragen.',
      hintQuestion: 'Wo schlafen 4 Personen in den 20 Nächten zwischen Tag 1 und Tag 21?',
    });
  } else if (daysWithAccommodation < 15) {
    checks.push({
      id: 'accommodation',
      title: 'Unterkunft für 20 Nächte',
      severity: 'warn',
      detail: `Kosten sind drin (${formatEur(
        summary.byCategory.accommodation
      )}), aber erst ${daysWithAccommodation} von 20 Nächten im Tagesplan eingetragen.`,
      hintQuestion:
        'Schaut im 21-Tage-Planer nach: Habt ihr für jede Nacht einen Schlafplatz notiert?',
    });
  } else {
    checks.push({
      id: 'accommodation',
      title: 'Unterkunft für 20 Nächte',
      severity: 'pass',
      detail: `${daysWithAccommodation}/20 Übernachtungstage dokumentiert (${formatEur(
        summary.byCategory.accommodation
      )}).`,
      hintQuestion: 'Passt die Unterkunft (4 Betten / Familienzimmer) zur Gruppengröße?',
    });
  }

  // 7. Verpflegung (realistisch für 4 Personen × 21 Tage)
  const foodPerPersonPerDay =
    summary.byCategory.food / (TRIP_CONSTRAINTS.PERSON_COUNT * TRIP_CONSTRAINTS.TOTAL_DAYS);
  if (summary.byCategory.food === 0) {
    checks.push({
      id: 'food',
      title: 'Verpflegung (Essen & Trinken)',
      severity: 'fail',
      detail: '0 € für Verpflegung! Niemand kann 3 Wochen ohne Essen reisen.',
      hintQuestion:
        'Wie viel kostet Essen pro Person am Tag im Zielland? Multipliziere mit 4 Personen × 21 Tagen!',
    });
  } else if (foodPerPersonPerDay < 10) {
    checks.push({
      id: 'food',
      title: 'Verpflegung (Essen & Trinken)',
      severity: 'warn',
      detail: `Nur ca. ${formatEur(foodPerPersonPerDay)} pro Person und Tag (${formatEur(
        summary.byCategory.food
      )} gesamt).`,
      hintQuestion: 'Reicht das wirklich für Frühstück, Mittag, Abendessen und Getränke im Urlaub?',
    });
  } else {
    checks.push({
      id: 'food',
      title: 'Verpflegung (Essen & Trinken)',
      severity: 'pass',
      detail: `Ca. ${formatEur(foodPerPersonPerDay)} pro Person & Tag (${formatEur(
        summary.byCategory.food
      )} gesamt).`,
      hintQuestion: 'Habt ihr auch an Verpflegung während der An- und Abreise gedacht?',
    });
  }

  // 8. Unternehmungen über die 3 Wochen
  const totalActivities = project.days.reduce((sum, d) => sum + d.activities.length, 0);
  const daysWithActivities = project.days.filter((d) => d.activities.length > 0).length;
  if (totalActivities === 0) {
    checks.push({
      id: 'activities',
      title: 'Unternehmungen in 3 Wochen',
      severity: 'fail',
      detail: 'Noch keine einzige Unternehmung im 21-Tage-Plan eingetragen.',
      hintQuestion: 'Was wollt ihr vor Ort entdecken (Museen, Natur, Strände, Städte, Ausflüge)?',
    });
  } else if (daysWithActivities < 10) {
    checks.push({
      id: 'activities',
      title: 'Unternehmungen in 3 Wochen',
      severity: 'warn',
      detail: `Bisher ${totalActivities} Unternehmungen an ${daysWithActivities} von 21 Tagen geplant.`,
      hintQuestion:
        'Was passiert an den übrigen Tagen? Auch Ruhetage oder Strandtage sollten kurz benannt sein.',
    });
  } else {
    checks.push({
      id: 'activities',
      title: 'Unternehmungen in 3 Wochen',
      severity: 'pass',
      detail: `${totalActivities} Programmpunkte auf ${daysWithActivities}/21 Tagen verteilt.`,
      hintQuestion:
        'Sind die Eintrittspreise für alle 4 Personen (inkl. Kinderermäßigung) im Kassenbuch?',
    });
  }

  // 9. Transport vor Ort
  if (summary.byCategory.local_transport === 0 && sortedStops.length > 1) {
    checks.push({
      id: 'local-transport',
      title: 'Transport vor Ort',
      severity: 'warn',
      detail: 'Für Bus, Bahn, Mietwagen oder Transfers am Zielort sind noch 0 € eingetragen.',
      hintQuestion:
        'Wie bewegt ihr euch zwischen Unterkunft, Sehenswürdigkeiten und Etappen fort?',
    });
  } else if (summary.byCategory.local_transport > 0) {
    checks.push({
      id: 'local-transport',
      title: 'Transport vor Ort',
      severity: 'pass',
      detail: `${formatEur(summary.byCategory.local_transport)} für Mobilität vor Ort eingeplant.`,
      hintQuestion: 'Gibt es für Kinder/Schüler günstige Wochentickets oder Familientarife?',
    });
  }

  // 10. Notfall-Puffer
  const totalReserve = summary.byCategory.buffer + Math.max(0, summary.remaining);
  if (summary.totalSpent > 0 && totalReserve < 300) {
    checks.push({
      id: 'buffer',
      title: 'Notfall-Puffer & Reserve',
      severity: 'warn',
      detail: `Nur ${formatEur(totalReserve)} Reserve (Puffer + Restbudget).`,
      hintQuestion:
        'Was passiert, wenn ein Zug verpasst wird oder jemand zum Arzt muss? Plant einen kleinen Puffer ein!',
    });
  } else if (summary.totalSpent > 0) {
    checks.push({
      id: 'buffer',
      title: 'Notfall-Puffer & Reserve',
      severity: 'pass',
      detail: `${formatEur(totalReserve)} Sicherheitspolster vorhanden.`,
      hintQuestion: 'Wisst ihr genau, wofür euer Puffer gedacht ist?',
    });
  }

  // 11. Eigene Begründung für das Reisedossier
  if (project.motivation.trim().length < 20) {
    checks.push({
      id: 'motivation',
      title: 'Reise-Begründung (Dossier)',
      severity: 'info',
      detail: 'Kurze Begründung für den Vortrag fehlt noch.',
      hintQuestion: 'Warum passt euer Reiseziel gut und warum ist eure Planung realistisch?',
    });
  } else {
    checks.push({
      id: 'motivation',
      title: 'Reise-Begründung (Dossier)',
      severity: 'pass',
      detail: 'Begründung für die Präsentation ausgefüllt.',
      hintQuestion: 'Könnt ihr eure Zahlen im Vortrag gut erklären?',
    });
  }

  const passCount = checks.filter((c) => c.severity === 'pass').length;
  const failCount = checks.filter((c) => c.severity === 'fail').length;
  const scorePercent = Math.round((passCount / checks.length) * 100);

  let statusTone: 'healthy' | 'attention' | 'failed' = 'attention';
  let statusLabel = 'In Planung';
  if (failCount > 0 || summary.remaining < 0) {
    statusTone = 'failed';
    statusLabel = summary.remaining < 0 ? 'Budget überschritten' : 'Wichtige Lücken';
  } else if (scorePercent >= 85) {
    statusTone = 'healthy';
    statusLabel = 'Realistisch & rund';
  }

  return { checks, scorePercent, statusTone, statusLabel };
}

export function getCategoryLabel(cat: BudgetCategory): string {
  return BUDGET_CATEGORY_META[cat].label;
}
