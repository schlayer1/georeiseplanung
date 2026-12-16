import React, { useMemo, useRef } from 'react';
import {
  Download,
  FileText,
  Presentation,
  Printer,
  Upload,
} from 'lucide-react';
import {
  calculateBudgetSummary,
  evaluateRealism,
  formatEur,
} from '../../lib/realism';
import {
  exportProjectAsJsonFile,
  parseImportedProjectJson,
} from '../../lib/projectStorage';
import {
  BUDGET_CATEGORY_META,
  BudgetCategory,
  ClassTripConfig,
  DEFAULT_CLASS_CONFIG,
  EMPTY_GEO_PROFILE,
  formatDurationLabel,
  TRANSPORT_MODE_META,
  TripProject,
} from '../../types/trip';
import { KitButton, StatusPill } from '../ui/Primitives';

interface PrintDossierScreenProps {
  project: TripProject;
  classConfig?: ClassTripConfig;
  onImportProject?: (imported: TripProject) => void;
  onNotify?: (msg: string, tone?: 'teal' | 'amber' | 'danger' | 'blue') => void;
  onOpenPresentation?: () => void;
}

export const PrintDossierScreen: React.FC<PrintDossierScreenProps> = ({
  project,
  classConfig = DEFAULT_CLASS_CONFIG,
  onImportProject,
  onNotify,
  onOpenPresentation,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const summary = useMemo(() => calculateBudgetSummary(project, classConfig), [project, classConfig]);
  const realism = useMemo(() => evaluateRealism(project, classConfig), [project, classConfig]);
  const sortedStops = useMemo(
    () => [...project.stops].sort((a, b) => a.order - b.order),
    [project.stops]
  );
  const geo = { ...EMPTY_GEO_PROFILE, ...(project.geoProfile || {}) };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportProject) return;
    try {
      const text = await file.text();
      const parsed = parseImportedProjectJson(text);
      onImportProject(parsed);
      onNotify?.('Reiseplan erfolgreich geladen.', 'teal');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Datei konnte nicht geladen werden.',
        'danger'
      );
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Aktionsleiste (wird beim Drucken ausgeblendet) */}
      <div className="hbs-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-hbs-blue shrink-0" />
          <div>
            <h2 className="text-base font-bold text-hbs-slate-dark">
              Reise-Dossier & Abgabe (DIN A4)
            </h2>
            <p className="text-xs text-hbs-slate-muted">
              Drucke dein Exposé als PDF, starte den Smartboard-Vortrag oder sichere als `.json`-Datei.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPresentation && (
            <KitButton type="button" variant="action" size="sm" onClick={onOpenPresentation}>
              <Presentation className="w-4 h-4" />
              <span>Präsentation</span>
            </KitButton>
          )}
          {onImportProject && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <KitButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                <span>Datei laden</span>
              </KitButton>
            </>
          )}
          <KitButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              exportProjectAsJsonFile(project);
              onNotify?.('Projekt-Datei (.json) heruntergeladen.', 'teal');
            }}
          >
            <Download className="w-4 h-4" />
            <span>Sichern (.json)</span>
          </KitButton>
          <KitButton type="button" variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            <span>Drucken / PDF</span>
          </KitButton>
        </div>
      </div>

      {/* Druckbares A4-Exposé */}
      <div id="printable-dossier" className="hbs-card p-6 sm:p-8 space-y-6 bg-white">
        {/* Kopfzeile mit Schulwappen */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-hbs-blue/20">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-hbs-blue/20 shrink-0 flex items-center justify-center">
              <img
                src="/Siegel_bunt.png"
                alt="Heimbürgeschule Kahla Siegel"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="font-mono-geist text-[10px] uppercase tracking-[0.14em] text-hbs-blue font-semibold">
                Heimbürgeschule Kahla · Geografie Klasse {project.className}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-hbs-slate-dark font-outfit">
                {project.tripTitle.trim() || `${formatDurationLabel(classConfig.totalDays)}-Reiseplanung (Entwurf)`}
              </h1>
              <div className="text-xs text-hbs-slate-muted mt-0.5">
                Erstellt von: <strong>{project.studentName}</strong>
                {project.partnerName ? (
                  <>
                    {' '}
                    & <strong>{project.partnerName}</strong>
                  </>
                ) : null}{' '}
                ({project.studentCode}) · Gruppe: {project.groupMembers} · Reisezeit:{' '}
                {project.travelSeason}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <StatusPill
              tone={realism.statusTone}
              label={`Realismus: ${realism.scorePercent} %`}
            />
          </div>
        </div>

        {/* Eckdaten-Box */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 print-avoid-break">
          <div className="p-3 rounded-xl bg-hbs-bg border border-hbs-blue/15 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase text-hbs-slate-muted">
              Gesamtkosten
            </div>
            <div className="text-sm sm:text-base lg:text-lg font-bold text-hbs-slate-dark font-outfit tabular-nums">
              {formatEur(summary.totalSpent)}
            </div>
            <div className="text-[11px] text-hbs-slate-muted">
              Limit: {formatEur(classConfig.maxBudgetEur)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-hbs-bg border border-hbs-blue/15 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase text-hbs-slate-muted">
              Restbudget
            </div>
            <div
              className={`text-sm sm:text-base lg:text-lg font-bold font-outfit tabular-nums ${
                summary.remaining < 0 ? 'text-rose-600' : 'text-hbs-teal-deep'
              }`}
            >
              {formatEur(summary.remaining)}
            </div>
            <div className="text-[11px] text-hbs-slate-muted">
              {classConfig.personCount} Personen · {classConfig.totalDays} Tage
            </div>
          </div>
          <div className="p-3 rounded-xl bg-hbs-bg border border-hbs-blue/15 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase text-hbs-slate-muted">
              Pro Person
            </div>
            <div className="text-sm sm:text-base lg:text-lg font-bold text-hbs-blue-dark font-outfit tabular-nums">
              {formatEur(summary.perPerson)}
            </div>
            <div className="text-[11px] text-hbs-slate-muted">
              {formatEur(summary.perDay)} / Tag (Gruppe)
            </div>
          </div>
          <div className="p-3 rounded-xl bg-hbs-bg border border-hbs-blue/15 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase text-hbs-slate-muted">
              Reisestationen
            </div>
            <div className="text-sm sm:text-base lg:text-lg font-bold text-hbs-slate-dark font-outfit tabular-nums">
              {sortedStops.length} Etappen
            </div>
            <div className="text-[11px] text-hbs-slate-muted">Start: {project.startOrigin}</div>
          </div>
        </div>

        {/* Geografie-Steckbrief */}
        <div className="p-4 rounded-xl bg-hbs-bg border border-hbs-blue/15 print-avoid-break space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-hbs-teal-deep">
            Geografie-Steckbrief des Reiseziels
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-hbs-slate-muted">Kontinent: </span>
              <strong className="text-hbs-slate-dark">{geo.continent || '—'}</strong>
            </div>
            <div>
              <span className="text-hbs-slate-muted">Land/Hauptstadt: </span>
              <strong className="text-hbs-slate-dark">{geo.countryAndCapital || '—'}</strong>
            </div>
            <div>
              <span className="text-hbs-slate-muted">Sprache: </span>
              <strong className="text-hbs-slate-dark">{geo.language || '—'}</strong>
            </div>
            <div>
              <span className="text-hbs-slate-muted">Währung: </span>
              <strong className="text-hbs-slate-dark">{geo.currency || '—'}</strong>
            </div>
            <div>
              <span className="text-hbs-slate-muted">Klima/Wetter: </span>
              <strong className="text-hbs-slate-dark">{geo.climateAndWeather || '—'}</strong>
            </div>
            <div>
              <span className="text-hbs-slate-muted">Zeitunterschied: </span>
              <strong className="text-hbs-slate-dark">{geo.timeZoneDiff || '—'}</strong>
            </div>
          </div>
        </div>

        {/* Begründung */}
        <div className="p-4 rounded-xl bg-hbs-blue-soft border border-hbs-blue/15 print-avoid-break">
          <div className="text-xs font-bold uppercase tracking-wider text-hbs-blue-dark mb-1">
            Unsere Begründung & Auswahl
          </div>
          <p className="text-sm text-hbs-slate-dark whitespace-pre-line">
            {project.motivation.trim() || 'Noch keine schriftliche Begründung eingetragen.'}
          </p>
        </div>

        {project.teacherFeedback && project.teacherFeedback.trim() && (
          <div className="p-4 rounded-xl bg-hbs-teal-light border border-hbs-teal/25 print-avoid-break">
            <div className="text-xs font-bold uppercase tracking-wider text-hbs-teal-deep mb-1">
              Rückmeldung der Lehrkraft
            </div>
            <p className="text-sm text-hbs-slate-dark whitespace-pre-line">
              {project.teacherFeedback}
            </p>
          </div>
        )}

        {/* Reiseroute & Verkehrsmittel */}
        <div className="space-y-2 print-avoid-break">
          <h3 className="text-sm font-bold uppercase tracking-wider text-hbs-slate-dark border-b border-hbs-blue/15 pb-1">
            1. Reiseroute & Verkehrsmittel
          </h3>
          {sortedStops.length === 0 ? (
            <p className="text-xs text-hbs-slate-muted">Keine Stationen eingetragen.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sortedStops.map((s, idx) => (
                <div key={s.id} className="p-2.5 rounded-xl border border-hbs-blue/15 text-xs">
                  <div className="font-bold text-hbs-slate-dark">
                    {idx + 1}. {s.name} ({s.country}) · Tag {s.arrivalDay}–{s.departureDay}
                  </div>
                  <div className="text-hbs-slate-muted mt-0.5">
                    Verkehrsmittel: {TRANSPORT_MODE_META[s.transportFromPrev].label}
                    {s.transportNote ? ` (${s.transportNote})` : ''}
                    {s.stayName ? ` · Unterkunft: ${s.stayName}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Kassenbuch-Zusammenfassung */}
        <div className="space-y-2 print-avoid-break">
          <h3 className="text-sm font-bold uppercase tracking-wider text-hbs-slate-dark border-b border-hbs-blue/15 pb-1">
            2. Kostenverteilung nach Kategorien
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => (
              <div
                key={cat}
                className="p-2.5 rounded-xl border border-hbs-blue/15 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-hbs-slate">
                  {BUDGET_CATEGORY_META[cat].shortLabel}
                </span>
                <span className="font-mono-geist font-bold text-hbs-slate-dark">
                  {formatEur(summary.byCategory[cat])}
                </span>
              </div>
            ))}
          </div>

          {project.budgetItems.length > 0 && (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-hbs-blue/20 text-hbs-slate-muted">
                    <th className="py-1.5 pr-2">Kategorie</th>
                    <th className="py-1.5 pr-2">Posten</th>
                    <th className="py-1.5 pr-2">Rechenweg</th>
                    <th className="py-1.5 text-right">Summe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hbs-blue/10">
                  {project.budgetItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-1.5 pr-2 text-hbs-slate-muted">
                        {BUDGET_CATEGORY_META[item.category].shortLabel}
                      </td>
                      <td className="py-1.5 pr-2 font-medium text-hbs-slate-dark">
                        {item.title}
                        {item.sourceNote ? (
                          <span className="text-hbs-slate-muted"> ({item.sourceNote})</span>
                        ) : null}
                      </td>
                      <td className="py-1.5 pr-2 font-mono-geist text-hbs-slate-muted">
                        {formatEur(item.unitPrice)} × {item.quantity} {item.quantityUnit}
                      </td>
                      <td className="py-1.5 text-right font-mono-geist font-bold text-hbs-slate-dark">
                        {formatEur(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Tagesplan */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-hbs-slate-dark border-b border-hbs-blue/15 pb-1">
            3. {classConfig.totalDays}-Tage-Überblick ({formatDurationLabel(classConfig.totalDays)})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {project.days.map((day) => {
              const matchedStop =
                project.stops.find((s) => s.id === day.stopId) ||
                project.stops.find(
                  (s) => day.dayNumber >= s.arrivalDay && day.dayNumber <= s.departureDay
                );
              return (
                <div
                  key={day.dayNumber}
                  className="p-2.5 rounded-xl border border-hbs-blue/15 text-[11px] space-y-1 print-avoid-break"
                >
                  <div className="flex items-center justify-between font-bold text-hbs-slate-dark gap-1">
                    <span>
                      Tag {day.dayNumber}
                      {day.dayType ? ` · ${day.dayType}` : ''}
                    </span>
                    {matchedStop && (
                      <span className="text-hbs-blue truncate max-w-[110px]">
                        {matchedStop.name}
                      </span>
                    )}
                  </div>
                  {day.transportNote && (
                    <div className="text-hbs-slate-muted">
                      <strong>Weg:</strong> {day.transportNote}
                    </div>
                  )}
                  {day.dayNumber < classConfig.totalDays && day.accommodation && (
                    <div className="text-hbs-teal-deep">
                      <strong>Schlafplatz:</strong> {day.accommodation}
                    </div>
                  )}
                  {day.activities.length > 0 ? (
                    <ul className="list-disc pl-4 space-y-0.5 text-hbs-slate">
                      {day.activities.map((a) => (
                        <li key={a.id}>
                          {a.timeOfDay && a.timeOfDay !== 'Ganztags' ? (
                            <>
                              <span className="font-semibold">{a.timeOfDay}:</span> {a.title}
                            </>
                          ) : (
                            a.title
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-slate-400 italic">Kein Programm eingetragen</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
