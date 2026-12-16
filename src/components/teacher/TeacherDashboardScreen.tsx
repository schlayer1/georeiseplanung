import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  GraduationCap,
  Key,
  MessageSquareText,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  calculateBudgetSummary,
  evaluateRealism,
  formatEur,
} from '../../lib/realism';
import { parseImportedProjectJson } from '../../lib/projectStorage';
import {
  ClassTripConfig,
  formatDurationLabel,
  TripProject,
} from '../../types/trip';
import { KitButton, StatusPill } from '../ui/Primitives';

interface TeacherDashboardScreenProps {
  projects: TripProject[];
  classConfig: ClassTripConfig;
  onSaveClassConfig: (config: ClassTripConfig) => Promise<void> | void;
  onImportProjects: (imported: TripProject[]) => void;
  onInspectProject: (project: TripProject) => void;
  onDeleteProject: (studentCode: string) => void;
  onSaveFeedback: (studentCode: string, feedback: string) => Promise<void> | void;
}

export const TeacherDashboardScreen: React.FC<TeacherDashboardScreenProps> = ({
  projects,
  classConfig,
  onSaveClassConfig,
  onImportProjects,
  onInspectProject,
  onDeleteProject,
  onSaveFeedback,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [editingFeedbackCode, setEditingFeedbackCode] = useState<string | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Class Config Editor State
  const [budgetDraft, setBudgetDraft] = useState(String(classConfig.maxBudgetEur));
  const [daysDraft, setDaysDraft] = useState(String(classConfig.totalDays));
  const [personsDraft, setPersonsDraft] = useState(String(classConfig.personCount));
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setBudgetDraft(String(classConfig.maxBudgetEur));
    setDaysDraft(String(classConfig.totalDays));
    setPersonsDraft(String(classConfig.personCount));
  }, [classConfig.maxBudgetEur, classConfig.totalDays, classConfig.personCount]);

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const maxBudgetEur = Math.max(100, Math.min(250000, Math.round(Number(budgetDraft) || 15000)));
    const totalDays = Math.max(1, Math.min(60, Math.round(Number(daysDraft) || 21)));
    const personCount = Math.max(1, Math.min(20, Math.round(Number(personsDraft) || 4)));
    setSavingConfig(true);
    try {
      await onSaveClassConfig({ maxBudgetEur, totalDays, personCount });
    } finally {
      setSavingConfig(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const stopNames = p.stops.map((s) => `${s.name} ${s.country}`).join(' ').toLowerCase();
      return (
        p.studentName.toLowerCase().includes(q) ||
        (p.partnerName || '').toLowerCase().includes(q) ||
        p.studentCode.toLowerCase().includes(q) ||
        p.className.toLowerCase().includes(q) ||
        p.tripTitle.toLowerCase().includes(q) ||
        stopNames.includes(q)
      );
    });
  }, [projects, searchTerm]);

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const loaded: TripProject[] = [];
    let failed = 0;

    for (const file of files) {
      try {
        const text = await file.text();
        loaded.push(parseImportedProjectJson(text));
      } catch {
        failed += 1;
      }
    }

    if (loaded.length > 0) {
      onImportProjects(loaded);
    }
    setUploadNotice(
      `${loaded.length} Schüler-Reiseplan${loaded.length === 1 ? '' : 'e'} geladen${
        failed > 0 ? ` (${failed} ungültig)` : ''
      }.`
    );
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const parsedDaysPreview = Math.max(1, Math.min(60, Math.round(Number(daysDraft) || 21)));

  return (
    <div className="space-y-5">
      <div className="hbs-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-hbs-slate-dark text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-hbs-slate-dark">
              Lehrkraft-Dashboard · Vorgaben, Kürzel & Abgaben
            </h2>
            <p className="text-xs sm:text-sm text-hbs-slate-muted">
              Stelle Budget & Reisedauer für die Klasse ein, gib Feedback oder prüfe fertige Dossiers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".json,application/json"
            onChange={handleMultiUpload}
            className="hidden"
          />
          <KitButton
            type="button"
            variant="primary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            <span>Schüler-Dateien (.json) laden</span>
          </KitButton>
        </div>
      </div>

      {/* Klassen-Vorgaben (Budget & Reisedauer) */}
      <form onSubmit={handleConfigSubmit} className="hbs-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-hbs-blue" />
            <div>
              <h3 className="text-base font-bold text-hbs-slate-dark">
                Klassen-Vorgaben vor dem Planungsstart festlegen
              </h3>
              <p className="text-xs text-hbs-slate-muted">
                Aktuell aktiv:{' '}
                <strong>{formatEur(classConfig.maxBudgetEur)}</strong> ·{' '}
                <strong>{formatDurationLabel(classConfig.totalDays)}</strong> ·{' '}
                <strong>{classConfig.personCount} Personen</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Standard (15.000 € · 21 T.)', budget: '15000', days: '21', persons: '4' },
              { label: '2 Wochen (9.500 € · 14 T.)', budget: '9500', days: '14', persons: '4' },
              { label: '1 Woche (4.500 € · 7 T.)', budget: '4500', days: '7', persons: '4' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setBudgetDraft(preset.budget);
                  setDaysDraft(preset.days);
                  setPersonsDraft(preset.persons);
                }}
                className="min-h-[34px] px-2.5 rounded-full bg-hbs-blue-soft text-hbs-blue-dark text-xs font-semibold hover:bg-hbs-blue/15 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label
              htmlFor="teacher-config-budget"
              className="block text-xs font-semibold text-hbs-slate-dark mb-1"
            >
              Budget-Limit (€)
            </label>
            <input
              id="teacher-config-budget"
              type="number"
              min={100}
              max={250000}
              step={100}
              value={budgetDraft}
              onChange={(e) => setBudgetDraft(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono font-bold"
            />
          </div>

          <div>
            <label
              htmlFor="teacher-config-days"
              className="block text-xs font-semibold text-hbs-slate-dark mb-1"
            >
              Reisedauer in Tagen ({formatDurationLabel(parsedDaysPreview)})
            </label>
            <input
              id="teacher-config-days"
              type="number"
              min={1}
              max={60}
              value={daysDraft}
              onChange={(e) => setDaysDraft(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono font-bold"
            />
          </div>

          <div>
            <label
              htmlFor="teacher-config-persons"
              className="block text-xs font-semibold text-hbs-slate-dark mb-1"
            >
              Personenanzahl
            </label>
            <input
              id="teacher-config-persons"
              type="number"
              min={1}
              max={20}
              value={personsDraft}
              onChange={(e) => setPersonsDraft(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono font-bold"
            />
          </div>

          <KitButton type="submit" variant="teal" disabled={savingConfig} className="w-full">
            <Save className="w-4 h-4" />
            <span>{savingConfig ? 'Speichert…' : 'Vorgaben speichern'}</span>
          </KitButton>
        </div>
      </form>

      {uploadNotice && (
        <div className="hbs-subcard p-3.5 text-xs sm:text-sm font-semibold text-hbs-teal-deep">
          {uploadNotice}
        </div>
      )}

      {/* Suchfeld */}
      <div className="hbs-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-hbs-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Nach Schülername, Partner, Kürzel (z. B. LUMU), Klasse oder Reiseziel suchen…"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-hbs-slate-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
          />
        </div>
        <div className="font-mono-geist text-xs text-hbs-slate-muted shrink-0">
          {filtered.length} von {projects.length} Projekten
        </div>
      </div>

      {/* Kartenliste */}
      {filtered.length === 0 ? (
        <div className="hbs-card p-8 text-center text-sm text-hbs-slate-muted">
          Noch keine Projekte vorhanden. Sobald sich Schülerinnen und Schüler mit ihrem Kürzel
          anmelden, erscheinen ihre Stände automatisch hier.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
          {filtered.map((proj) => {
            const summary = calculateBudgetSummary(proj, classConfig);
            const realism = evaluateRealism(proj, classConfig);
            const plannedDays = proj.days.filter(
              (d) => d.activities.length > 0 || d.accommodation.trim()
            ).length;
            const isEditingFeedback = editingFeedbackCode === proj.studentCode;

            return (
              <div
                key={proj.studentCode}
                className="hbs-card p-4 sm:p-5 space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Kürzel-Badge + 1-Klick-Kopieren */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-900 px-2 py-0.5 rounded-md font-mono text-xs font-bold">
                        <Key className="w-3 h-3 text-amber-700" />
                        <span>Login: {proj.studentCode || '—'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(proj.studentCode || '');
                          setCopiedCode(proj.studentCode || null);
                          setTimeout(() => setCopiedCode(null), 2500);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-hbs-blue hover:bg-blue-50 px-1.5 py-0.5 rounded transition cursor-pointer"
                      >
                        {copiedCode === proj.studentCode ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 font-bold">Kopiert!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Kopieren</span>
                          </>
                        )}
                      </button>
                    </div>

                    <StatusPill tone={realism.statusTone} label={`${realism.scorePercent} %`} />
                  </div>

                  <div>
                    <div className="text-xs font-mono-geist text-hbs-blue uppercase">
                      {proj.studentName}
                      {proj.partnerName ? ` & ${proj.partnerName}` : ''} · Klasse {proj.className}
                    </div>
                    <h3 className="text-base font-bold text-hbs-slate-dark mt-0.5">
                      {proj.tripTitle.trim() || 'Ohne Projekttitel'}
                    </h3>
                    <div className="text-xs text-hbs-slate-muted mt-0.5">
                      Etappen:{' '}
                      {proj.stops.length > 0
                        ? proj.stops.map((s) => s.name).join(' → ')
                        : 'noch keine'}
                    </div>
                  </div>

                  <div className="hbs-subcard p-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-hbs-slate-muted">Budget</div>
                      <div
                        className={`font-mono-geist font-bold ${
                          summary.totalSpent > classConfig.maxBudgetEur
                            ? 'text-rose-600'
                            : 'text-hbs-slate-dark'
                        }`}
                      >
                        {formatEur(summary.totalSpent)}
                      </div>
                    </div>
                    <div>
                      <div className="text-hbs-slate-muted">Tage geplant</div>
                      <div className="font-mono-geist font-bold text-hbs-slate-dark">
                        {plannedDays} / {classConfig.totalDays}
                      </div>
                    </div>
                  </div>

                  {/* Lehrkraft-Feedback direkt bearbeiten */}
                  {isEditingFeedback ? (
                    <div className="hbs-subcard p-3 space-y-2 border border-hbs-teal/35">
                      <label className="block text-[11px] font-bold text-hbs-teal-deep">
                        Rückmeldung für {proj.studentName}:
                      </label>
                      <textarea
                        rows={2}
                        value={feedbackDraft}
                        onChange={(e) => setFeedbackDraft(e.target.value)}
                        placeholder="z. B. Tolle Route! Schaut euch noch die Verpflegungskosten an."
                        className="w-full p-2 rounded-lg border border-hbs-slate-border bg-white text-xs"
                      />
                      <div className="flex justify-end gap-1.5">
                        <KitButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingFeedbackCode(null)}
                        >
                          Abbrechen
                        </KitButton>
                        <KitButton
                          type="button"
                          variant="teal"
                          size="sm"
                          onClick={async () => {
                            await onSaveFeedback(proj.studentCode, feedbackDraft.trim());
                            setEditingFeedbackCode(null);
                          }}
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Speichern</span>
                        </KitButton>
                      </div>
                    </div>
                  ) : proj.teacherFeedback && proj.teacherFeedback.trim() ? (
                    <div className="hbs-subcard p-2.5 text-xs bg-hbs-teal-light/50 text-hbs-slate-dark">
                      <span className="font-bold text-hbs-teal-deep">Feedback: </span>
                      {proj.teacherFeedback}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-hbs-blue/10 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <KitButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => onInspectProject(proj)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Dossier</span>
                    </KitButton>
                    <KitButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditingFeedbackCode(proj.studentCode);
                        setFeedbackDraft(proj.teacherFeedback || '');
                      }}
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>Feedback</span>
                    </KitButton>
                  </div>

                  <button
                    type="button"
                    aria-label={`Projekt ${proj.studentCode} entfernen`}
                    onClick={() => onDeleteProject(proj.studentCode)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-hbs-slate-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
