import React from 'react';
import {
  ArrowRight,
  Compass,
  Globe2,
  MessageSquareText,
} from 'lucide-react';
import {
  ClassTripConfig,
  EMPTY_GEO_PROFILE,
  GeoProfile,
  TripProject,
  TripStop,
} from '../../types/trip';
import { InteractiveRouteMap } from '../map/InteractiveRouteMap';
import { KitButton } from '../ui/Primitives';

interface Step1DestinationAndMapProps {
  project: TripProject;
  classConfig: ClassTripConfig;
  onUpdateProjectMeta: (patch: Partial<TripProject>) => void;
  onAddStop: (stopData: Omit<TripStop, 'id' | 'order'>) => void;
  onRemoveStop: (stopId: string) => void;
  onUpdateStop: (stopId: string, patch: Partial<TripStop>) => void;
  onNextStep: () => void;
}

export const Step1DestinationAndMap: React.FC<Step1DestinationAndMapProps> = ({
  project,
  classConfig,
  onUpdateProjectMeta,
  onAddStop,
  onRemoveStop,
  onUpdateStop,
  onNextStep,
}) => {
  const geo: GeoProfile = { ...EMPTY_GEO_PROFILE, ...(project.geoProfile || {}) };

  const updateGeo = (field: keyof GeoProfile, value: string) => {
    onUpdateProjectMeta({
      geoProfile: { ...geo, [field]: value },
    });
  };

  return (
    <div className="space-y-5">
      {/* Lehrkraft-Feedback Banner (falls vorhanden) */}
      {project.teacherFeedback && project.teacherFeedback.trim().length > 0 && (
        <div className="hbs-card p-4 border-2 border-hbs-teal/35 bg-hbs-teal-light/60 flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-hbs-teal text-white flex items-center justify-center shrink-0">
            <MessageSquareText className="w-4 h-4" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-bold uppercase tracking-wider text-hbs-teal-deep">
              Rückmeldung deiner Lehrkraft
              {project.teacherFeedbackAt
                ? ` (${new Date(project.teacherFeedbackAt).toLocaleDateString('de-DE')})`
                : ''}
            </div>
            <p className="text-sm text-hbs-slate-dark whitespace-pre-line font-medium">
              {project.teacherFeedback}
            </p>
          </div>
        </div>
      )}

      {/* Steckbrief + Geografie-Steckbrief in einer ruhigen Karte */}
      <div className="hbs-card p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-hbs-blue" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
                1. Euer Reiseziel & Geografie-Steckbrief
              </h2>
              <p className="text-xs text-hbs-slate-muted">
                Gebt eurer Reise einen Namen und tragt die wichtigsten Geografie-Fakten ein.
              </p>
            </div>
          </div>
        </div>

        {/* Basis-Angaben */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
              Titel eurer Reise
            </label>
            <input
              type="text"
              value={project.tripTitle}
              onChange={(e) => onUpdateProjectMeta({ tripTitle: e.target.value })}
              placeholder="z. B. Mit Bahn & Fähre durch Norwegen"
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-medium"
            />
          </div>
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
              placeholder="z. B. Sommerferien"
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
            />
          </div>
        </div>

        {/* Geografie-Steckbrief durch feine Linie abgetrennt */}
        <div className="pt-4 border-t border-hbs-blue/15 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-hbs-teal-deep">
            <Globe2 className="w-4 h-4" />
            <span>Geografie-Steckbrief des Hauptreiseziels</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                placeholder="z. B. Gemäßigt, ca. 20 °C"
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

      {/* Interaktive Weltkarte direkt darunter */}
      <InteractiveRouteMap
        stops={project.stops}
        totalDays={classConfig.totalDays}
        onAddStop={onAddStop}
        onRemoveStop={onRemoveStop}
        onUpdateStop={onUpdateStop}
      />

      {/* Klarer Weiter-Button */}
      <div className="flex justify-end pt-1">
        <KitButton type="button" variant="primary" onClick={onNextStep}>
          <span>Weiter zu Schritt 2: Plan & Kosten</span>
          <ArrowRight className="w-4 h-4" />
        </KitButton>
      </div>
    </div>
  );
};
