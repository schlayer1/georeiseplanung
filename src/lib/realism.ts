import {
  BudgetCategory,
  BUDGET_CATEGORY_META,
  ClassTripConfig,
  DEFAULT_CLASS_CONFIG,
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

export function calculateBudgetSummary(
  project: TripProject,
  config: ClassTripConfig = DEFAULT_CLASS_CONFIG
): BudgetSummary {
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
  const remaining = config.maxBudgetEur - totalSpent;
  const percentUsed = (totalSpent / Math.max(1, config.maxBudgetEur)) * 100;

  return {
    totalSpent,
    remaining,
    percentUsed,
    perPerson: totalSpent / Math.max(1, config.personCount),
    perDay: totalSpent / Math.max(1, config.totalDays),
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
 * Didaktischer Realismus-Check mit dynamischen Klassen-Vorgaben (Budget, Reisedauer, Personen).
 */
export function evaluateRealism(
  project: TripProject,
  config: ClassTripConfig = DEFAULT_CLASS_CONFIG
): {
  checks: RealismCheckItem[];
  scorePercent: number;
  statusTone: 'healthy' | 'attention' | 'failed';
  statusLabel: string;
} {
  const summary = calculateBudgetSummary(project, config);
  const checks: RealismCheckItem[] = [];
  const totalDays = config.totalDays;
  const totalNights = Math.max(0, totalDays - 1);
  const personCount = config.personCount;

  // 1. Budget-Grenze
  const formattedMaxBudget = formatEur(config.maxBudgetEur);
  if (summary.totalSpent === 0) {
    checks.push({
      id: 'budget-limit',
      title: `${formattedMaxBudget}-Budget einhalten`,
      severity: 'info',
      detail: 'Du hast noch keine Kosten im Kassenbuch eingetragen.',
      hintQuestion: 'Welche großen Kostenblöcke fallen zuerst an (Flug/Zug, Unterkunft)?',
    });
  } else if (summary.remaining < 0) {
    checks.push({
      id: 'budget-limit',
      title: `${formattedMaxBudget}-Budget einhalten`,
      severity: 'fail',
      detail: `Budget um ${formatEur(Math.abs(summary.remaining))} überschritten!`,
      hintQuestion:
        'Wo könnt ihr realistisch sparen (z. B. Jugendherberge statt Hotel, Picknick statt Restaurant)?',
    });
  } else {
    checks.push({
      id: 'budget-limit',
      title: `${formattedMaxBudget}-Budget einhalten`,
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
  const lastDayHasTransport = Boolean(project.days[totalDays - 1]?.transportNote.trim());
  if (summary.byCategory.travel_main === 0) {
    checks.push({
      id: 'travel-main',
      title: `An- & Abreise für ${personCount} Personen`,
      severity: 'fail',
      detail: '0 € in der Kategorie „An- & Abreise“ eingetragen.',
      hintQuestion: `Wie kommt ihr hin UND wieder zurück? Habt ihr die Tickets für alle ${personCount} Personen gerechnet?`,
    });
  } else if (mainTravelItems.length === 1 && !lastDayHasTransport) {
    checks.push({
      id: 'travel-main',
      title: `An- & Abreise für ${personCount} Personen`,
      severity: 'warn',
      detail: `Anreise eingetragen, aber Tag ${totalDays} hat noch keinen Rückreise-Vermerk.`,
      hintQuestion: `Ist im Preis wirklich die Rückfahrt/der Rückflug am ${totalDays}. Tag schon enthalten?`,
    });
  } else {
    checks.push({
      id: 'travel-main',
      title: `An- & Abreise für ${personCount} Personen`,
      severity: 'pass',
      detail: `${formatEur(summary.byCategory.travel_main)} für Hauptverkehrsmittel eingeplant.${
        day1HasTransport && lastDayHasTransport ? ` (Tag 1 & ${totalDays} vermerkt)` : ''
      }`,
      hintQuestion: 'Kommt ihr rechtzeitig vom Bahnhof/Flughafen zur ersten Unterkunft?',
    });
  }

  // 6. Unterkunft für alle Nächte
  if (totalNights > 0) {
    const daysWithAccommodation = project.days.filter(
      (d) => d.dayNumber < totalDays && d.accommodation.trim().length > 0
    ).length;
    const minRecommendedNights = Math.max(1, Math.ceil(totalNights * 0.7));
    if (summary.byCategory.accommodation === 0) {
      checks.push({
        id: 'accommodation',
        title: `Unterkunft für ${totalNights} Nächte`,
        severity: 'fail',
        detail: 'Noch keine Übernachtungskosten eingetragen.',
        hintQuestion: `Wo schlafen ${personCount} Personen in den ${totalNights} Nächten zwischen Tag 1 und Tag ${totalDays}?`,
      });
    } else if (daysWithAccommodation < minRecommendedNights) {
      checks.push({
        id: 'accommodation',
        title: `Unterkunft für ${totalNights} Nächte`,
        severity: 'warn',
        detail: `Kosten sind drin (${formatEur(
          summary.byCategory.accommodation
        )}), aber erst ${daysWithAccommodation} von ${totalNights} Nächten im Tagesplan eingetragen.`,
        hintQuestion: `Schaut im ${totalDays}-Tage-Planer nach: Habt ihr für jede Nacht einen Schlafplatz notiert?`,
      });
    } else {
      checks.push({
        id: 'accommodation',
        title: `Unterkunft für ${totalNights} Nächte`,
        severity: 'pass',
        detail: `${daysWithAccommodation}/${totalNights} Übernachtungstage dokumentiert (${formatEur(
          summary.byCategory.accommodation
        )}).`,
        hintQuestion: 'Passt die Unterkunft zur Gruppengröße?',
      });
    }
  }

  // 7. Verpflegung
  const foodPerPersonPerDay =
    summary.byCategory.food / (Math.max(1, personCount) * Math.max(1, totalDays));
  if (summary.byCategory.food === 0) {
    checks.push({
      id: 'food',
      title: 'Verpflegung (Essen & Trinken)',
      severity: 'fail',
      detail: `0 € für Verpflegung! Niemand kann ${totalDays} Tage ohne Essen reisen.`,
      hintQuestion: `Wie viel kostet Essen pro Person am Tag? Multipliziere mit ${personCount} Personen × ${totalDays} Tagen!`,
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

  // 8. Unternehmungen
  const totalActivities = project.days.reduce((sum, d) => sum + d.activities.length, 0);
  const daysWithActivities = project.days.filter((d) => d.activities.length > 0).length;
  const minActivityDays = Math.max(2, Math.ceil(totalDays * 0.45));
  if (totalActivities === 0) {
    checks.push({
      id: 'activities',
      title: `Unternehmungen in ${totalDays} Tagen`,
      severity: 'fail',
      detail: `Noch keine einzige Unternehmung im ${totalDays}-Tage-Plan eingetragen.`,
      hintQuestion: 'Was wollt ihr vor Ort entdecken (Museen, Natur, Strände, Städte, Ausflüge)?',
    });
  } else if (daysWithActivities < minActivityDays) {
    checks.push({
      id: 'activities',
      title: `Unternehmungen in ${totalDays} Tagen`,
      severity: 'warn',
      detail: `Bisher ${totalActivities} Unternehmungen an ${daysWithActivities} von ${totalDays} Tagen geplant.`,
      hintQuestion:
        'Was passiert an den übrigen Tagen? Auch Ruhetage oder Strandtage sollten kurz benannt sein.',
    });
  } else {
    checks.push({
      id: 'activities',
      title: `Unternehmungen in ${totalDays} Tagen`,
      severity: 'pass',
      detail: `${totalActivities} Programmpunkte auf ${daysWithActivities}/${totalDays} Tagen verteilt.`,
      hintQuestion: `Sind die Eintrittspreise für alle ${personCount} Personen im Kassenbuch?`,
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
  const minReserve = Math.max(150, Math.round(config.maxBudgetEur * 0.02));
  const totalReserve = summary.byCategory.buffer + Math.max(0, summary.remaining);
  if (summary.totalSpent > 0 && totalReserve < minReserve) {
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

  // 11. Eigene Begründung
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

export interface SimpleAmpelCheck {
  id: 'budget' | 'route' | 'sleep' | 'food' | 'activities';
  label: string;
  status: 'pass' | 'warn' | 'fail';
  summary: string;
  targetStep: 1 | 2 | 3;
}

/**
 * Vereinfachte 5-Punkte-Ampel speziell für Klasse 6:
 * 1. Budget passt, 2. Hin- & Rückweg da, 3. Schlafplatz da, 4. Essen da, 5. Aktivitäten da.
 */
export function evaluateSimpleStudentChecks(
  project: TripProject,
  config: ClassTripConfig = DEFAULT_CLASS_CONFIG
): SimpleAmpelCheck[] {
  const summary = calculateBudgetSummary(project, config);
  const totalDays = config.totalDays;
  const totalNights = Math.max(0, totalDays - 1);
  const sortedStops = [...project.stops].sort((a, b) => a.order - b.order);

  // 1. Budget passt
  let budgetStatus: SimpleAmpelCheck['status'] = 'warn';
  let budgetSummary = `Noch keine Ausgaben eingetragen (Limit: ${formatEur(config.maxBudgetEur)}).`;
  if (summary.totalSpent > config.maxBudgetEur) {
    budgetStatus = 'fail';
    budgetSummary = `${formatEur(summary.totalSpent - config.maxBudgetEur)} über dem Budget!`;
  } else if (summary.totalSpent > 0) {
    budgetStatus = 'pass';
    budgetSummary = `${formatEur(summary.totalSpent)} verplant · ${formatEur(summary.remaining)} übrig.`;
  }

  // 2. Hin- & Rückweg da
  let routeStatus: SimpleAmpelCheck['status'] = 'fail';
  let routeSummary = 'Noch kein Ziel auf der Karte und keine An-/Abreise eingetragen.';
  const hasStops = sortedStops.length >= 2;
  const hasTravelCost = summary.byCategory.travel_main > 0;
  let transportIssue = '';
  for (let i = 1; i < sortedStops.length; i++) {
    const prev = sortedStops[i - 1];
    const curr = sortedStops[i];
    const dist = haversineDistanceKm(prev.lat, prev.lng, curr.lat, curr.lng);
    if (curr.transportFromPrev === 'bike_walk' && dist > 150) {
      transportIssue = `${prev.name} → ${curr.name} (${dist} km per Fahrrad?)`;
      break;
    }
    if ((curr.transportFromPrev === 'car_bus' || curr.transportFromPrev === 'train') && dist > 3500) {
      transportIssue = `${prev.name} → ${curr.name} (${dist} km ohne Flug/Schiff?)`;
      break;
    }
  }
  if (hasStops && hasTravelCost && !transportIssue) {
    routeStatus = 'pass';
    routeSummary = `${sortedStops.length} Stationen & ${formatEur(summary.byCategory.travel_main)} für An-/Abreise.`;
  } else if (sortedStops.length > 0 || hasTravelCost) {
    routeStatus = 'warn';
    routeSummary = transportIssue
      ? `Prüfen: ${transportIssue}`
      : !hasStops
      ? 'Start & mindestens 1 Reiseziel auf der Karte setzen.'
      : 'Tickets für Hin- & Rückweg noch im Kassenbuch eintragen.';
  }

  // 3. Schlafplatz da
  const nightsWithStay = project.days.filter(
    (d) => d.dayNumber < totalDays && d.accommodation.trim().length > 0
  ).length;
  let sleepStatus: SimpleAmpelCheck['status'] = 'fail';
  let sleepSummary = `Noch keine Unterkunft für die ${totalNights} Nächte geplant.`;
  if (summary.byCategory.accommodation > 0 && nightsWithStay >= Math.max(1, Math.ceil(totalNights * 0.7))) {
    sleepStatus = 'pass';
    sleepSummary = `${nightsWithStay}/${totalNights} Nächte & ${formatEur(summary.byCategory.accommodation)} eingeplant.`;
  } else if (summary.byCategory.accommodation > 0 || nightsWithStay > 0) {
    sleepStatus = 'warn';
    sleepSummary =
      summary.byCategory.accommodation === 0
        ? `${nightsWithStay}/${totalNights} Nächte notiert – Kosten im Kassenbuch fehlen noch.`
        : `Kosten drin (${formatEur(summary.byCategory.accommodation)}), erst ${nightsWithStay}/${totalNights} Nächte im Plan.`;
  }

  // 4. Essen da
  const foodPerPersonDay =
    summary.byCategory.food / (Math.max(1, config.personCount) * Math.max(1, totalDays));
  let foodStatus: SimpleAmpelCheck['status'] = 'fail';
  let foodSummary = `Noch 0 € für Essen & Trinken eingetragen.`;
  if (foodPerPersonDay >= 10) {
    foodStatus = 'pass';
    foodSummary = `${formatEur(summary.byCategory.food)} (ca. ${formatEur(foodPerPersonDay)} pro Person/Tag).`;
  } else if (summary.byCategory.food > 0) {
    foodStatus = 'warn';
    foodSummary = `Nur ca. ${formatEur(foodPerPersonDay)} pro Person/Tag – reicht das?`;
  }

  // 5. Aktivitäten da
  const totalActivities = project.days.reduce((sum, d) => sum + d.activities.length, 0);
  const daysWithActivities = project.days.filter((d) => d.activities.length > 0).length;
  const minActivityDays = Math.max(2, Math.ceil(totalDays * 0.45));
  let actStatus: SimpleAmpelCheck['status'] = 'fail';
  let actSummary = 'Noch keine Unternehmungen im Reiseplan eingetragen.';
  if (daysWithActivities >= minActivityDays) {
    actStatus = 'pass';
    actSummary = `${totalActivities} Unternehmungen an ${daysWithActivities}/${totalDays} Tagen.`;
  } else if (totalActivities > 0) {
    actStatus = 'warn';
    actSummary = `${totalActivities} Ideen an ${daysWithActivities}/${totalDays} Tagen – plane noch ein paar mehr Tage!`;
  }

  return [
    {
      id: 'budget',
      label: '1. Budget passt',
      status: budgetStatus,
      summary: budgetSummary,
      targetStep: 2,
    },
    {
      id: 'route',
      label: '2. Hin- & Rückweg da',
      status: routeStatus,
      summary: routeSummary,
      targetStep: 1,
    },
    {
      id: 'sleep',
      label: '3. Schlafplatz da',
      status: sleepStatus,
      summary: sleepSummary,
      targetStep: 2,
    },
    {
      id: 'food',
      label: '4. Essen da',
      status: foodStatus,
      summary: foodSummary,
      targetStep: 2,
    },
    {
      id: 'activities',
      label: '5. Aktivitäten da',
      status: actStatus,
      summary: actSummary,
      targetStep: 2,
    },
  ];
}

export function getCategoryLabel(cat: BudgetCategory): string {
  return BUDGET_CATEGORY_META[cat].label;
}
