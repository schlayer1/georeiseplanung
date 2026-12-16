import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Presentation,
  ShieldAlert,
} from 'lucide-react';
import { SimpleAmpelCheck } from '../../lib/realism';
import { ClassTripConfig, TripProject } from '../../types/trip';
import { PrintDossierScreen } from '../dossier/PrintDossierScreen';
import { KitButton } from '../ui/Primitives';
import { StudentStep } from './StudentWorkspaceShell';

interface Step3CheckAndExportProps {
  project: TripProject;
  classConfig: ClassTripConfig;
  ampelChecks: SimpleAmpelCheck[];
  onUpdateMotivation: (motivation: string) => void;
  onJumpToStep: (step: StudentStep) => void;
  onOpenPresentation: () => void;
  onImportProject: (imported: TripProject) => void;
  onNotify: (msg: string, tone?: 'teal' | 'amber' | 'danger' | 'blue') => void;
}

export const Step3CheckAndExport: React.FC<Step3CheckAndExportProps> = ({
  project,
  classConfig,
  ampelChecks,
  onUpdateMotivation,
  onJumpToStep,
  onOpenPresentation,
  onImportProject,
  onNotify,
}) => {
  const passedCount = ampelChecks.filter((c) => c.status === 'pass').length;

  return (
    <div className="space-y-5">
      {/* 5 klare Ampel-Punkte + Begründung (beim Drucken ausgeblendet) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print:hidden">
        <div className="lg:col-span-7 hbs-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
                Reise-Check: Passt alles? ({passedCount}/5 grün)
              </h2>
              <p className="text-xs text-hbs-slate-muted">
                Wenn alle 5 Punkte grün sind, ist eure Reise komplett und realistisch geplant.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {ampelChecks.map((chk) => {
              const Icon =
                chk.status === 'pass'
                  ? CheckCircle2
                  : chk.status === 'fail'
                  ? ShieldAlert
                  : AlertTriangle;
              const badgeCls =
                chk.status === 'pass'
                  ? 'text-hbs-teal bg-hbs-teal-light border-hbs-teal/25'
                  : chk.status === 'fail'
                  ? 'text-rose-700 bg-rose-50 border-rose-200'
                  : 'text-hbs-amber-dark bg-hbs-amber-light border-hbs-amber/30';

              return (
                <div
                  key={chk.id}
                  className="hbs-subcard p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${badgeCls}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-hbs-slate-dark">{chk.label}</div>
                      <div className="text-xs text-hbs-slate-muted">{chk.summary}</div>
                    </div>
                  </div>
                  {chk.status !== 'pass' && (
                    <KitButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                      onClick={() => onJumpToStep(chk.targetStep)}
                    >
                      <span>Ergänzen</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </KitButton>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 hbs-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
              Eure Begründung für den Vortrag
            </h2>
            <p className="text-xs text-hbs-slate-muted">
              Erklärt in 3–4 Sätzen: Warum habt ihr dieses Ziel gewählt und warum reicht euer Geld?
            </p>
            <textarea
              rows={5}
              value={project.motivation}
              onChange={(e) => onUpdateMotivation(e.target.value)}
              placeholder="z. B. Wir haben uns für Norwegen entschieden, weil wir mit Zug und Fähre viel Natur sehen können. Durch die Jugendherberge und Supermarkt-Verpflegung bleiben wir sicher unter unserem Budget…"
              className="w-full p-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
            />
          </div>

          <div className="flex flex-col gap-2">
            <KitButton
              type="button"
              variant="action"
              onClick={onOpenPresentation}
              className="w-full"
            >
              <Presentation className="w-4 h-4" />
              <span>Smartboard-Präsentation starten</span>
            </KitButton>
            <KitButton
              type="button"
              variant="secondary"
              onClick={() => onJumpToStep(2)}
              className="w-full"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Zurück zu Schritt 2: Plan & Kosten</span>
            </KitButton>
          </div>
        </div>
      </div>

      {/* Fertiges DIN-A4-Reise-Dossier zum Drucken / PDF */}
      <PrintDossierScreen
        project={project}
        classConfig={classConfig}
        onImportProject={onImportProject}
        onNotify={onNotify}
        onOpenPresentation={onOpenPresentation}
      />
    </div>
  );
};
