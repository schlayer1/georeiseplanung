import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  HelpCircle,
  LogOut,
  X,
} from 'lucide-react';
import { SPRING_PILL, SPRING_SNAPPY } from '../../lib/motion';
import { formatEur, SimpleAmpelCheck } from '../../lib/realism';
import { ClassTripConfig, formatDurationLabel, TripProject } from '../../types/trip';
import { SkylineToast } from '../layout/AppShellStarter';
import { KitButton } from '../ui/Primitives';

export type StudentStep = 1 | 2 | 3;

interface StudentWorkspaceShellProps {
  project: TripProject;
  classConfig: ClassTripConfig;
  activeStep: StudentStep;
  onSelectStep: (step: StudentStep) => void;
  totalSpent: number;
  remaining: number;
  ampelChecks: SimpleAmpelCheck[];
  syncState: 'idle' | 'saving' | 'synced' | 'offline';
  onOpenHelp: () => void;
  onLogout: () => void;
  toasts: SkylineToast[];
  onDismissToast: (id: string) => void;
  children: React.ReactNode;
}

export const StudentWorkspaceShell: React.FC<StudentWorkspaceShellProps> = ({
  project,
  classConfig,
  activeStep,
  onSelectStep,
  totalSpent,
  remaining,
  ampelChecks,
  syncState,
  onOpenHelp,
  onLogout,
  toasts,
  onDismissToast,
  children,
}) => {
  const passedCount = ampelChecks.filter((c) => c.status === 'pass').length;
  const percentUsed = Math.min(100, (totalSpent / Math.max(1, classConfig.maxBudgetEur)) * 100);
  const isOverBudget = remaining < 0;

  const steps: { id: StudentStep; short: string; label: string }[] = [
    { id: 1, short: '1', label: 'Ziel & Karte' },
    { id: 2, short: '2', label: 'Plan & Kosten' },
    { id: 3, short: '3', label: 'Check & Abgabe' },
  ];

  return (
    <div className="hbs-ground min-h-screen">
      <div className="w-full max-w-[1600px] mx-auto p-3 sm:p-5 space-y-4">
        {/* Ruhige Top-Bar ohne Doppel-Sidebar (beim Drucken ausgeblendet) */}
        <header className="hbs-card p-3.5 sm:p-5 space-y-3.5 print:hidden">
          {/* Zeile 1: Schulwappen + Schülerinfo + Cloud + Hilfe + Abmelden */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white p-1 border border-hbs-blue/20 shadow-xs shrink-0 flex items-center justify-center">
                <img
                  src="/Siegel_bunt.png"
                  alt="Heimbürgeschule Kahla Siegel"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="font-mono-geist text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-hbs-blue font-semibold truncate">
                  Weltentdecker 6 · Klasse {project.className} · Kürzel {project.studentCode}
                </div>
                <div className="text-base sm:text-lg font-bold text-hbs-slate-dark truncate font-outfit">
                  {project.tripTitle.trim() ||
                    `${project.studentName}${
                      project.partnerName ? ` & ${project.partnerName}` : ''
                    } · ${formatDurationLabel(classConfig.totalDays)}`}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  syncState === 'synced'
                    ? 'bg-hbs-teal-light border-hbs-teal/25 text-hbs-teal-deep'
                    : syncState === 'saving'
                    ? 'bg-hbs-blue-light border-hbs-blue/25 text-hbs-blue-dark'
                    : 'bg-hbs-amber-light border-hbs-amber/25 text-hbs-amber-dark'
                }`}
              >
                {syncState === 'offline' ? (
                  <CloudOff className="w-3.5 h-3.5" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>
                  {syncState === 'synced'
                    ? 'Gespeichert'
                    : syncState === 'saving'
                    ? 'Speichert…'
                    : 'Lokal'}
                </span>
              </span>

              <KitButton type="button" variant="secondary" size="sm" onClick={onOpenHelp}>
                <HelpCircle className="w-4 h-4" />
                <span>Anleitung</span>
              </KitButton>

              <KitButton type="button" variant="dark" size="sm" onClick={onLogout}>
                <LogOut className="w-4 h-4" />
                <span>Abmelden</span>
              </KitButton>
            </div>
          </div>

          {/* Zeile 2: Feste Budget- & 5-Punkte-Ampel-Leiste */}
          <div className="hbs-subcard p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-hbs-slate-dark">
                  Budget: <strong className="font-mono-geist">{formatEur(totalSpent)}</strong> von{' '}
                  <strong className="font-mono-geist">{formatEur(classConfig.maxBudgetEur)}</strong>
                </span>
                <span
                  className={`font-mono-geist font-bold ${
                    isOverBudget ? 'text-rose-600' : 'text-hbs-teal-deep'
                  }`}
                >
                  {isOverBudget
                    ? `${formatEur(Math.abs(remaining))} drüber!`
                    : `${formatEur(remaining)} übrig`}
                </span>
              </div>
              <div className="hbs-recessed h-3 rounded-full overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOverBudget
                      ? 'bg-rose-500'
                      : percentUsed > 92
                      ? 'bg-hbs-amber'
                      : 'bg-hbs-teal'
                  }`}
                  style={{ width: `${percentUsed}%` }}
                />
              </div>
            </div>

            {/* Kompakte 5-Ampel-Leiste */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <span className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted mr-1">
                Check {passedCount}/5:
              </span>
              {ampelChecks.map((chk) => {
                const pillCls =
                  chk.status === 'pass'
                    ? 'bg-hbs-teal-light border-hbs-teal/30 text-hbs-teal-deep'
                    : chk.status === 'fail'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-hbs-amber-light border-hbs-amber/30 text-hbs-amber-dark';
                const dotCls =
                  chk.status === 'pass'
                    ? 'bg-hbs-teal'
                    : chk.status === 'fail'
                    ? 'bg-rose-600'
                    : 'bg-hbs-amber';
                return (
                  <button
                    key={chk.id}
                    type="button"
                    onClick={() => onSelectStep(chk.targetStep)}
                    title={chk.summary}
                    className={`min-h-[30px] px-2 py-0.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-85 transition ${pillCls}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${dotCls}`} />
                    <span>{chk.label.replace(/^\d+\.\s*/, '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zeile 3: 3 große klare Schritt-Buttons */}
          <nav
            aria-label="Reiseplanung in 3 Schritten"
            className="hbs-recessed p-1.5 rounded-[18px] grid grid-cols-3 gap-1.5"
          >
            {steps.map((st) => {
              const active = activeStep === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectStep(st.id)}
                  className={`relative min-h-[48px] px-3 rounded-[14px] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-hbs-slate-dark'
                      : 'text-hbs-slate-muted hover:text-hbs-slate-dark'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="student-3-step-pill"
                      transition={SPRING_PILL}
                      className="hbs-raised-pill absolute inset-0 rounded-[14px]"
                    />
                  )}
                  <span
                    className={`relative z-10 w-6 h-6 rounded-full text-xs font-mono-geist font-bold flex items-center justify-center shrink-0 ${
                      active ? 'bg-hbs-blue text-white' : 'bg-white/80 text-hbs-slate-muted'
                    }`}
                  >
                    {st.short}
                  </span>
                  <span className="relative z-10 truncate">{st.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Hauptbereich */}
        <main className="hbs-stage p-4 sm:p-6">
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none print:hidden">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={SPRING_SNAPPY}
              className="pointer-events-auto hbs-card px-4 py-3 flex items-center justify-between gap-3 shadow-lg"
            >
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-hbs-slate-dark">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    t.tone === 'amber'
                      ? 'text-hbs-amber'
                      : t.tone === 'danger'
                      ? 'text-rose-600'
                      : t.tone === 'blue'
                      ? 'text-hbs-blue'
                      : 'text-hbs-teal'
                  }`}
                />
                <span>{t.title}</span>
              </span>
              <button
                type="button"
                onClick={() => onDismissToast(t.id)}
                aria-label="Hinweis schließen"
                className="text-hbs-slate-muted hover:text-hbs-slate-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
