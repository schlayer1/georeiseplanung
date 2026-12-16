import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Globe2,
  HelpCircle,
  Info,
  MessageSquareText,
  Presentation,
  ShieldAlert,
} from 'lucide-react';
import {
  calculateBudgetSummary,
  evaluateRealism,
  formatEur,
} from '../../lib/realism';
import {
  ClassTripConfig,
  DEFAULT_CLASS_CONFIG,
  EMPTY_GEO_PROFILE,
  formatDurationLabel,
  GeoProfile,
  TripProject,
} from '../../types/trip';
import { KitButton, StatusPill } from '../ui/Primitives';

interface OverviewRealismScreenProps {
  project: TripProject;
  classConfig?: ClassTripConfig;
  onUpdateProjectMeta: (patch: Partial<TripProject>) => void;
  onNavigate: (tab: string) => void;
  onOpenPresentation: () => void;
}

export const OverviewRealismScreen: React.FC<OverviewRealismScreenProps> = ({
  project,
  classConfig = DEFAULT_CLASS_CONFIG,
  onUpdateProjectMeta,
  onNavigate,
  onOpenPresentation,
}) => {
  const summary = useMemo(() => calculateBudgetSummary(project, classConfig), [project, classConfig]);
  const realism = useMemo(() => evaluateRealism(project, classConfig), [project, classConfig]);
  const totalDays = classConfig.totalDays;
  const totalNights = Math.max(0, totalDays - 1);
  const geo: GeoProfile = { ...EMPTY_GEO_PROFILE, ...(project.geoProfile || {}) };

  const updateGeo = (field: keyof GeoProfile, value: string) => {
    onUpdateProjectMeta({
      geoProfile: { ...geo, [field]: value },
    });
  };

  const plannedDays = useMemo(
    () => project.days.filter((d) => d.activities.length > 0 || d.accommodation.trim()).length,
    [project.days]
  );

  const jumpForCheck = (id: string) => {
    if (id === 'stops' || id === 'transport-realism') return onNavigate('map');
    if (id === 'activities' || id === 'accommodation') return onNavigate('planner');
    if (
      id === 'budget-limit' ||
      id === 'travel-main' ||
      id === 'food' ||
      id === 'local-transport' ||
      id === 'buffer'
    )
      return onNavigate('budget');
    if (id === 'geo-profile' || id === 'motivation') return onNavigate('overview');
    return onNavigate('dossier');
  };

  return (
    <div className="space-y-5">
      {/* Lehrkraft-Feedback Banner */}
      {project.teacherFeedback && project.teacherFeedback.trim().length > 0 && (
        <div className="hbs-card p-4 sm:p-5 border-2 border-hbs-teal/35 bg-hbs-teal-light/60 flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-hbs-teal text-white flex items-center justify-center shrink-0">
            <MessageSquareText className="w-5 h-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-hbs-teal-deep">
                Rückmeldung deiner Lehrkraft
              </span>
              {project.teacherFeedbackAt && (
                <span className="font-mono-geist text-[11px] text-hbs-slate-muted">
                  ({new Date(project.teacherFeedbackAt).toLocaleDateString('de-DE')})
                </span>
              )}
            </div>
            <p className="text-sm text-hbs-slate-dark whitespace-pre-line font-medium">
              {project.teacherFeedback}
            </p>
          </div>
        </div>
      )}

      {/* Fester Klassenauftrag + Eckdaten */}
      <div className="hbs-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-mono-geist text-[11px] uppercase tracking-[0.14em] text-hbs-blue font-semibold">
              Geografie-Projekt · Klasse {project.className} · Kürzel {project.studentCode}
              {project.partnerName ? ` · Team mit ${project.partnerName}` : ''}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-hbs-slate-dark font-outfit">
              {project.tripTitle.trim() || `Eure Reiseplanung (Noch ohne Titel)`}
            </h2>
            <p className="text-xs sm:text-sm text-hbs-slate-muted">
              Vorgabe: <strong>{formatEur(classConfig.maxBudgetEur)}</strong> Maximalbudget ·{' '}
              <strong>{classConfig.personCount} Personen</strong> ·{' '}
              <strong>
                {formatDurationLabel(totalDays)} / {totalNights} Nächte
              </strong>
              . Alle Entscheidungen trefft ihr selbst!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <StatusPill
              tone={realism.statusTone}
              label={`${realism.statusLabel} (${realism.scorePercent} %)`}
            />
            <KitButton type="button" variant="action" size="sm" onClick={onOpenPresentation}>
              <Presentation className="w-4 h-4" />
              <span>Präsentation</span>
            </KitButton>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="hbs-subcard p-4">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Verplantes Budget
            </div>
            <div
              className={`font-outfit font-extralight text-3xl sm:text-4xl tabular-nums mt-1 ${
                summary.remaining < 0 ? 'text-rose-600' : 'text-hbs-slate-dark'
              }`}
            >
              {formatEur(summary.totalSpent)}
            </div>
            <div className="text-xs text-hbs-slate-muted mt-1">
              von {formatEur(classConfig.maxBudgetEur)} ({formatEur(summary.remaining)} frei)
            </div>
          </div>

          <div className="hbs-subcard p-4">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Karten-Etappen
            </div>
            <div className="font-outfit font-extralight text-3xl sm:text-4xl tabular-nums text-hbs-blue-dark mt-1">
              {project.stops.length}
            </div>
            <div className="text-xs text-hbs-slate-muted mt-1">
              {project.stops.length === 0
                ? 'Start & Ziel auf der Karte setzen'
                : project.stops.map((s) => s.name).slice(0, 3).join(' → ')}
            </div>
          </div>

          <div className="hbs-subcard p-4">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Tagesplan-Fortschritt
            </div>
            <div className="font-outfit font-extralight text-3xl sm:text-4xl tabular-nums text-hbs-teal-deep mt-1">
              {plannedDays} / {totalDays}
            </div>
            <div className="text-xs text-hbs-slate-muted mt-1">
              Tage mit Unterkunft oder Programm
            </div>
          </div>

          <div className="hbs-subcard p-4">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Merkzettel-Fundstücke
            </div>
            <div className="font-outfit font-extralight text-3xl sm:text-4xl tabular-nums text-hbs-slate-dark mt-1">
              {project.researchCards.length}
            </div>
            <div className="text-xs text-hbs-slate-muted mt-1">
              Eigene Recherchen & Preisquellen
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Linke Spalte: Reise-Steckbrief + Geografie-Steckbrief */}
        <div className="lg:col-span-5 space-y-5">
          <div className="hbs-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-hbs-blue" />
              <h3 className="text-base font-bold text-hbs-slate-dark">Euer Reise-Steckbrief</h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Titel eurer Reise
                </label>
                <input
                  type="text"
                  value={project.tripTitle}
                  onChange={(e) => onUpdateProjectMeta({ tripTitle: e.target.value })}
                  placeholder="z. B. Mit Bahn & Fähre durch Norwegen"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Startort
                  </label>
                  <input
                    type="text"
                    value={project.startOrigin}
                    onChange={(e) => onUpdateProjectMeta({ startOrigin: e.target.value })}
                    placeholder="z. B. Kahla / Jena"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Reisezeit / Saison
                  </label>
                  <input
                    type="text"
                    value={project.travelSeason}
                    onChange={(e) => onUpdateProjectMeta({ travelSeason: e.target.value })}
                    placeholder="z. B. Sommerferien (Juli)"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Partner/in (optional)
                  </label>
                  <input
                    type="text"
                    value={project.partnerName || ''}
                    onChange={(e) => onUpdateProjectMeta({ partnerName: e.target.value })}
                    placeholder="z. B. Mia Weber"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Wer reist mit? ({classConfig.personCount} Personen)
                  </label>
                  <input
                    type="text"
                    value={project.groupMembers}
                    onChange={(e) => onUpdateProjectMeta({ groupMembers: e.target.value })}
                    placeholder="2 Erw., 2 Kinder"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Eure Begründung für den Vortrag (Warum passt alles?)
                </label>
                <textarea
                  rows={3}
                  value={project.motivation}
                  onChange={(e) => onUpdateProjectMeta({ motivation: e.target.value })}
                  placeholder={`Erklärt in 3–4 Sätzen, warum ihr dieses Ziel gewählt habt, welche Verkehrsmittel sinnvoll sind und wie ihr mit den ${formatEur(classConfig.maxBudgetEur)} auskommt…`}
                  className="w-full p-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <KitButton variant="primary" size="sm" onClick={() => onNavigate('map')}>
                <span>1. Karte & Route</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </KitButton>
              <KitButton variant="secondary" size="sm" onClick={() => onNavigate('research')}>
                <span>2. Recherchieren</span>
              </KitButton>
              <KitButton variant="teal" size="sm" onClick={() => onNavigate('planner')}>
                <span>3. {totalDays}-Tage-Plan</span>
              </KitButton>
            </div>
          </div>

          {/* Geografie-Steckbrief */}
          <div className="hbs-card p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-hbs-teal" />
              <div>
                <h3 className="text-base font-bold text-hbs-slate-dark">
                  Geografie-Steckbrief des Reiseziels
                </h3>
                <p className="text-xs text-hbs-slate-muted">
                  Fürs Fach Geografie: Fakten zu eurem Hauptreiseziel sammeln.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Kontinent
                </label>
                <select
                  value={geo.continent}
                  onChange={(e) => updateGeo('continent', e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                >
                  <option value="">Kontinent wählen…</option>
                  <option value="Europa">Europa</option>
                  <option value="Asien">Asien</option>
                  <option value="Nordamerika">Nordamerika</option>
                  <option value="Südamerika">Südamerika</option>
                  <option value="Afrika">Afrika</option>
                  <option value="Australien & Ozeanien">Australien & Ozeanien</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Land & Hauptstadt
                </label>
                <input
                  type="text"
                  value={geo.countryAndCapital}
                  onChange={(e) => updateGeo('countryAndCapital', e.target.value)}
                  placeholder="z. B. Schweden / Stockholm"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Sprache(n)
                </label>
                <input
                  type="text"
                  value={geo.language}
                  onChange={(e) => updateGeo('language', e.target.value)}
                  placeholder="z. B. Schwedisch, Englisch"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Währung vor Ort
                </label>
                <input
                  type="text"
                  value={geo.currency}
                  onChange={(e) => updateGeo('currency', e.target.value)}
                  placeholder="z. B. Euro (€) oder SEK"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Klima & Wetter im Reisemonat
                </label>
                <input
                  type="text"
                  value={geo.climateAndWeather}
                  onChange={(e) => updateGeo('climateAndWeather', e.target.value)}
                  placeholder="z. B. Gemäßigt, ca. 20 °C, wenig Regen"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Zeitunterschied zu Deutschland
                </label>
                <input
                  type="text"
                  value={geo.timeZoneDiff}
                  onChange={(e) => updateGeo('timeZoneDiff', e.target.value)}
                  placeholder="z. B. ±0 Std. oder -6 Std."
                  className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Rechte Spalte: Realismus-Ampel & Denkfragen */}
        <div className="lg:col-span-7 hbs-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-hbs-slate-dark">
                Realismus-Checkliste (Denkhilfe)
              </h3>
              <p className="text-xs text-hbs-slate-muted">
                Prüft selbst, ob eure Planung wirklich funktioniert – die App verrät nichts vor,
                sondern stellt euch Kontrollfragen.
              </p>
            </div>
            <span className="font-mono-geist text-sm font-bold text-hbs-blue-dark shrink-0">
              {realism.scorePercent} % erfüllt
            </span>
          </div>

          <div className="space-y-2.5">
            {realism.checks.map((chk) => {
              const Icon =
                chk.severity === 'pass'
                  ? CheckCircle2
                  : chk.severity === 'fail'
                  ? ShieldAlert
                  : chk.severity === 'warn'
                  ? AlertTriangle
                  : Info;

              const colorCls =
                chk.severity === 'pass'
                  ? 'text-hbs-teal bg-hbs-teal-light border-hbs-teal/25'
                  : chk.severity === 'fail'
                  ? 'text-rose-700 bg-rose-50 border-rose-200'
                  : chk.severity === 'warn'
                  ? 'text-hbs-amber-dark bg-hbs-amber-light border-hbs-amber/30'
                  : 'text-hbs-blue-dark bg-hbs-blue-light border-hbs-blue/20';

              return (
                <div
                  key={chk.id}
                  className="hbs-subcard p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${colorCls}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-bold text-hbs-slate-dark">{chk.title}</div>
                      <div className="text-xs text-hbs-slate">{chk.detail}</div>
                      {chk.severity !== 'pass' && (
                        <div className="text-xs text-hbs-blue-dark flex items-start gap-1.5 pt-1">
                          <HelpCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            <strong>Denkfrage:</strong> {chk.hintQuestion}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {chk.severity !== 'pass' && chk.id !== 'geo-profile' && chk.id !== 'motivation' && (
                    <KitButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                      onClick={() => jumpForCheck(chk.id)}
                    >
                      <span>Öffnen</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </KitButton>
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
