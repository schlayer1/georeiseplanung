import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  Globe2,
  MapPin,
  Presentation,
  Wallet,
  X,
} from 'lucide-react';
import {
  calculateBudgetSummary,
  calculateTotalRouteKm,
  evaluateRealism,
  formatEur,
  haversineDistanceKm,
} from '../../lib/realism';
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

interface PresentationModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: TripProject;
  classConfig?: ClassTripConfig;
}

export const PresentationModeModal: React.FC<PresentationModeModalProps> = ({
  isOpen,
  onClose,
  project,
  classConfig = DEFAULT_CLASS_CONFIG,
}) => {
  const [slide, setSlide] = useState(0);
  const totalSlides = 5;

  const summary = useMemo(() => calculateBudgetSummary(project, classConfig), [project, classConfig]);
  const realism = useMemo(() => evaluateRealism(project, classConfig), [project, classConfig]);
  const sortedStops = useMemo(
    () => [...project.stops].sort((a, b) => a.order - b.order),
    [project.stops]
  );
  const totalKm = useMemo(() => calculateTotalRouteKm(sortedStops), [sortedStops]);
  const geo = { ...EMPTY_GEO_PROFILE, ...(project.geoProfile || {}) };

  useEffect(() => {
    if (!isOpen) return;
    setSlide(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(totalSlides - 1, s + 1));
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlide((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const slideTitles = [
    '1. Reiseziel & Geografie-Steckbrief',
    '2. Unsere Reiseroute & Verkehrsmittel',
    `3. Reiseverlauf (${formatDurationLabel(classConfig.totalDays)})`,
    `4. Unser ${formatEur(classConfig.maxBudgetEur)}-Budget`,
    '5. Realismus-Check & Begründung',
  ];

  const weekCount = Math.max(1, Math.ceil(classConfig.totalDays / 7));
  const weeks = Array.from({ length: weekCount }, (_, idx) => {
    const start = idx * 7 + 1;
    const end = Math.min(classConfig.totalDays, (idx + 1) * 7);
    return {
      label: `Woche ${idx + 1} (Tag ${start}–${end})`,
      days: project.days.slice(idx * 7, (idx + 1) * 7),
    };
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-hbs-slate-dark/85 backdrop-blur-md flex flex-col p-3 sm:p-6 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Smartboard-Präsentationsmodus"
    >
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-3 pb-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center">
            <img
              src="/Siegel_bunt.png"
              alt="Heimbürgeschule Kahla Siegel"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="font-mono-geist text-[11px] uppercase tracking-widest text-sky-200 truncate">
              Smartboard-Präsentation · Klasse {project.className} · {project.studentName}
              {project.partnerName ? ` & ${project.partnerName}` : ''}
            </div>
            <div className="text-base sm:text-lg font-bold truncate font-outfit">
              {slideTitles[slide]}
            </div>
          </div>
        </div>

        <KitButton type="button" variant="secondary" size="sm" onClick={onClose}>
          <X className="w-4 h-4" />
          <span>Beenden</span>
        </KitButton>
      </div>

      {/* Main Slide */}
      <div className="flex-1 max-w-6xl w-full mx-auto hbs-card p-6 sm:p-10 overflow-y-auto flex flex-col justify-between">
        {slide === 0 && (
          <div className="space-y-6 my-auto">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-hbs-blue-soft text-hbs-blue-dark text-xs font-bold">
                <Presentation className="w-3.5 h-3.5" />
                <span>
                  Geografie-Projekt · {classConfig.personCount} Personen ·{' '}
                  {formatDurationLabel(classConfig.totalDays)} · {formatEur(classConfig.maxBudgetEur)}
                </span>
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold text-hbs-slate-dark font-outfit">
                {project.tripTitle.trim() || 'Unsere geplante Reise'}
              </h2>
              <p className="text-base sm:text-lg text-hbs-slate-muted">
                Start ab <strong>{project.startOrigin}</strong> · Reisezeit:{' '}
                <strong>{project.travelSeason}</strong> · Gruppe:{' '}
                <strong>{project.groupMembers}</strong>
              </p>
            </div>

            <div className="hbs-subcard p-5 space-y-3">
              <div className="flex items-center gap-2 text-hbs-teal-deep font-bold text-base">
                <Globe2 className="w-5 h-5" />
                <span>Geografie-Steckbrief unseres Ziels</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-xs text-hbs-slate-muted">Kontinent</div>
                  <div className="font-bold text-hbs-slate-dark text-base">
                    {geo.continent || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-hbs-slate-muted">Land & Hauptstadt</div>
                  <div className="font-bold text-hbs-slate-dark text-base">
                    {geo.countryAndCapital || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-hbs-slate-muted">Klima & Wetter</div>
                  <div className="font-bold text-hbs-slate-dark text-base">
                    {geo.climateAndWeather || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-hbs-slate-muted">Sprache(n)</div>
                  <div className="font-bold text-hbs-slate-dark text-base">
                    {geo.language || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-hbs-slate-muted">Währung</div>
                  <div className="font-bold text-hbs-slate-dark text-base">
                    {geo.currency || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-hbs-slate-muted">Zeitunterschied</div>
                  <div className="font-bold text-hbs-slate-dark text-base">
                    {geo.timeZoneDiff || '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="space-y-5 my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-6 h-6 text-hbs-blue" />
                <h2 className="text-2xl sm:text-3xl font-bold text-hbs-slate-dark font-outfit">
                  Unsere Etappen ({sortedStops.length})
                </h2>
              </div>
              <div className="hbs-subcard px-4 py-2 text-sm font-mono-geist font-bold text-hbs-blue-dark">
                Gesamtstrecke: {totalKm.toLocaleString('de-DE')} km Luftlinie
              </div>
            </div>

            {sortedStops.length === 0 ? (
              <div className="hbs-hatched p-8 text-center text-hbs-slate-muted">
                Noch keine Stationen auf der Karte eingetragen.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {sortedStops.map((stop, idx) => {
                  const prev = idx > 0 ? sortedStops[idx - 1] : null;
                  const dist = prev ? haversineDistanceKm(prev.lat, prev.lng, stop.lat, stop.lng) : 0;
                  const mode = TRANSPORT_MODE_META[stop.transportFromPrev];
                  return (
                    <div key={stop.id} className="hbs-subcard p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-geist text-xs font-bold px-2.5 py-0.5 rounded-full bg-hbs-blue text-white">
                          Station {idx + 1}
                        </span>
                        <span className="font-mono-geist text-xs text-hbs-slate-muted">
                          Tag {stop.arrivalDay}–{stop.departureDay}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-hbs-slate-dark">{stop.name}</div>
                      <div className="text-xs text-hbs-slate-muted">{stop.country}</div>
                      {prev && (
                        <div className="text-xs font-semibold pt-1" style={{ color: mode.color }}>
                          {mode.label} · ca. {dist.toLocaleString('de-DE')} km
                          {stop.transportNote ? ` (${stop.transportNote})` : ''}
                        </div>
                      )}
                      {stop.stayName && (
                        <div className="text-xs text-hbs-teal-deep">
                          Unterkunft: {stop.stayName}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {slide === 2 && (
          <div className="space-y-4 my-auto">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-6 h-6 text-hbs-teal" />
              <h2 className="text-2xl sm:text-3xl font-bold text-hbs-slate-dark font-outfit">
                Unser Reiseverlauf ({formatDurationLabel(classConfig.totalDays)})
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {weeks.map((wk) => (
                <div key={wk.label} className="hbs-subcard p-4 space-y-2.5">
                  <div className="font-bold text-sm text-hbs-blue-dark border-b border-hbs-blue/15 pb-1.5">
                    {wk.label}
                  </div>
                  <div className="space-y-2">
                    {wk.days.map((d) => (
                      <div key={d.dayNumber} className="text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-hbs-slate-dark">Tag {d.dayNumber}</span>
                          {d.dayType && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-hbs-blue-soft text-hbs-blue-dark font-semibold">
                              {d.dayType}
                            </span>
                          )}
                        </div>
                        <div className="text-hbs-slate-muted">
                          {d.activities.length > 0
                            ? d.activities.map((a) => a.title).join(' · ')
                            : d.transportNote || d.accommodation || '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 3 && (
          <div className="space-y-6 my-auto">
            <div className="flex items-center gap-2">
              <Wallet className="w-6 h-6 text-hbs-blue" />
              <h2 className="text-2xl sm:text-3xl font-bold text-hbs-slate-dark font-outfit">
                Unser Kassenbuch (Maximal {formatEur(classConfig.maxBudgetEur)})
              </h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="hbs-subcard p-4">
                <div className="text-xs text-hbs-slate-muted">Gesamtkosten</div>
                <div className="text-2xl sm:text-3xl font-bold text-hbs-slate-dark font-outfit mt-1">
                  {formatEur(summary.totalSpent)}
                </div>
              </div>
              <div className="hbs-subcard p-4">
                <div className="text-xs text-hbs-slate-muted">Restbudget</div>
                <div
                  className={`text-2xl sm:text-3xl font-bold font-outfit mt-1 ${
                    summary.remaining < 0 ? 'text-rose-600' : 'text-hbs-teal-deep'
                  }`}
                >
                  {formatEur(summary.remaining)}
                </div>
              </div>
              <div className="hbs-subcard p-4">
                <div className="text-xs text-hbs-slate-muted">
                  Pro Person (÷ {classConfig.personCount})
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-hbs-blue-dark font-outfit mt-1">
                  {formatEur(summary.perPerson)}
                </div>
              </div>
              <div className="hbs-subcard p-4">
                <div className="text-xs text-hbs-slate-muted">
                  Pro Tag (÷ {classConfig.totalDays})
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-hbs-slate-dark font-outfit mt-1">
                  {formatEur(summary.perDay)}
                </div>
              </div>
            </div>

            <div className="hbs-recessed h-6 rounded-full overflow-hidden flex p-0.5">
              {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => {
                const value = summary.byCategory[cat];
                if (value <= 0) return null;
                const widthPct = Math.min(
                  100,
                  (value / Math.max(classConfig.maxBudgetEur, summary.totalSpent)) * 100
                );
                return (
                  <div
                    key={cat}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: BUDGET_CATEGORY_META[cat].color,
                    }}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => (
                <div key={cat} className="hbs-subcard p-3.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-hbs-slate-dark">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: BUDGET_CATEGORY_META[cat].color }}
                    />
                    {BUDGET_CATEGORY_META[cat].shortLabel}
                  </span>
                  <span className="font-mono-geist font-bold text-sm text-hbs-slate-dark">
                    {formatEur(summary.byCategory[cat])}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 4 && (
          <div className="space-y-6 my-auto">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="w-6 h-6 text-hbs-teal" />
                <h2 className="text-2xl sm:text-3xl font-bold text-hbs-slate-dark font-outfit">
                  Warum unsere Reise realistisch ist
                </h2>
              </div>
              <StatusPill
                tone={realism.statusTone}
                label={`Realismus-Check: ${realism.scorePercent} %`}
              />
            </div>

            <div className="hbs-subcard p-5 bg-hbs-blue-soft/60 text-base sm:text-lg text-hbs-slate-dark leading-relaxed whitespace-pre-line">
              {project.motivation.trim() || 'Noch keine Begründung eingetragen.'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {realism.checks.map((c) => (
                <div key={c.id} className="hbs-subcard p-3 flex items-center gap-2.5 text-xs sm:text-sm">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      c.severity === 'pass' ? 'text-hbs-teal' : 'text-hbs-amber'
                    }`}
                  />
                  <span className="font-semibold text-hbs-slate-dark">{c.title}:</span>
                  <span className="text-hbs-slate-muted truncate">{c.detail}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Slide Controls */}
      <div className="max-w-6xl w-full mx-auto pt-3 flex items-center justify-between gap-3">
        <KitButton
          type="button"
          variant="secondary"
          disabled={slide === 0}
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück</span>
        </KitButton>

        <div className="flex items-center gap-2">
          {Array.from({ length: totalSlides }, (_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Folie ${idx + 1}`}
              onClick={() => setSlide(idx)}
              className={`h-3 rounded-full transition-all cursor-pointer ${
                slide === idx ? 'w-8 bg-hbs-teal' : 'w-3 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>

        <KitButton
          type="button"
          variant="teal"
          disabled={slide === totalSlides - 1}
          onClick={() => setSlide((s) => Math.min(totalSlides - 1, s + 1))}
        >
          <span>Weiter</span>
          <ArrowRight className="w-4 h-4" />
        </KitButton>
      </div>
    </div>
  );
};
