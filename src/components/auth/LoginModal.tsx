import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  GraduationCap,
  Key,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  fetchTripByCodeFromCloud,
  resolveUniqueNewStudentCode,
  saveTripToCloud,
} from '../../lib/cloudSync';
import {
  createBlankProject,
  parseImportedProjectJson,
  resolveClassConfig,
  saveProject,
} from '../../lib/projectStorage';
import { formatEur } from '../../lib/realism';
import {
  generateStudentCode,
  verifyTeacherPasscode,
} from '../../lib/studentAuth';
import {
  formatDurationLabel,
  SchoolClassConfig,
  TripProject,
} from '../../types/trip';
import { KitButton, SegmentedControl } from '../ui/Primitives';

type LoginTab = 'existing' | 'new' | 'teacher';

interface LoginModalProps {
  onLoginStudent: (project: TripProject, infoNote?: string) => void;
  onLoginTeacher: () => void;
  onImportProject: (project: TripProject) => void;
  onShowWelcome: () => void;
  schoolClasses: SchoolClassConfig[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  onLoginStudent,
  onLoginTeacher,
  onImportProject,
  onShowWelcome,
  schoolClasses,
  selectedClassId,
  onSelectClass,
}) => {
  const [tab, setTab] = useState<LoginTab>('existing');
  const [existingCode, setExistingCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [teacherPasscode, setTeacherPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedClassObj = useMemo(
    () => schoolClasses.find((c) => c.id === selectedClassId) || schoolClasses[0],
    [schoolClasses, selectedClassId]
  );

  const activeConfig = useMemo(
    () => resolveClassConfig(schoolClasses, selectedClassObj?.name),
    [schoolClasses, selectedClassObj]
  );

  const previewCode = useMemo(() => generateStudentCode(fullName), [fullName]);

  const handleExistingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = existingCode.trim().toUpperCase();
    if (cleaned.length < 2) {
      setError('Bitte gib dein Kürzel ein (z. B. LUMU).');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const { project, cloudAvailable } = await fetchTripByCodeFromCloud(cleaned);
      if (!project) {
        setError(
          cloudAvailable
            ? `Kürzel „${cleaned}“ wurde noch nicht gefunden. Prüfe die Schreibweise oder lege unter „Neues Kürzel“ ein neues an.`
            : `Kürzel „${cleaned}“ ist auf diesem Gerät noch nicht gespeichert. Lege es unter „Neues Kürzel“ an.`
        );
        return;
      }
      onLoginStudent(project);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Bitte gib deinen Vor- und Nachnamen ein.');
      return;
    }
    if (!selectedClassObj) {
      setError('Bitte wähle deine Klasse aus.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const { code, wasCollisionAdjusted } = await resolveUniqueNewStudentCode(fullName.trim());
      const nowIso = new Date().toISOString();
      const fresh = createBlankProject({
        studentCode: code,
        studentName: fullName.trim(),
        partnerName: partnerName.trim(),
        className: selectedClassObj.name,
        totalDays: selectedClassObj.totalDays,
      });
      fresh.createdAt = nowIso;
      fresh.updatedAt = nowIso;

      saveProject(fresh);
      await saveTripToCloud(fresh);

      const note = wasCollisionAdjusted
        ? `Das Kürzel ${previewCode} war schon vergeben – dein eindeutiges Kürzel lautet: ${code} (Klasse ${selectedClassObj.name})`
        : `Dein Kürzel lautet ${code} (Klasse ${selectedClassObj.name}) – bitte gut merken!`;
      onLoginStudent(fresh, note);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyTeacherPasscode(teacherPasscode)) {
      setError('Das Lehrkraft-Passwort stimmt leider nicht.');
      return;
    }
    setError(null);
    onLoginTeacher();
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedProjectJson(text);
      setError(null);
      saveProject(imported);
      await saveTripToCloud(imported);
      onImportProject(imported);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Datei konnte nicht geladen werden.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="hbs-ground min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl hbs-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white p-1.5 border border-hbs-blue/20 shadow-xs shrink-0 flex items-center justify-center">
              <img
                src="/Siegel_bunt.png"
                alt="Heimbürgeschule Kahla Siegel"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-mono-geist text-[11px] uppercase tracking-[0.14em] text-hbs-blue font-semibold">
                Geografie · Heimbürgeschule Kahla
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-hbs-slate-dark font-outfit mt-0.5">
                Weltentdecker 6 · Anmeldung
              </h1>
              <p className="text-xs sm:text-sm text-hbs-slate-muted mt-1">
                {selectedClassObj ? `Klasse ${selectedClassObj.name}: ` : ''}
                {formatEur(activeConfig.maxBudgetEur)} · {activeConfig.personCount} Personen ·{' '}
                {formatDurationLabel(activeConfig.totalDays)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onShowWelcome}
            className="min-h-[38px] px-2.5 rounded-xl text-xs font-semibold text-hbs-blue hover:bg-hbs-blue-soft inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Anleitung</span>
          </button>
        </div>

        <div className="flex justify-center">
          <SegmentedControl
            layoutGroupId="login-mode-tabs"
            ariaLabel="Anmeldeart wählen"
            value={tab}
            onChange={(val) => {
              setTab(val);
              setError(null);
            }}
            options={[
              {
                id: 'existing',
                label: (
                  <>
                    <Key className="w-3.5 h-3.5" />
                    <span>Ich habe ein Kürzel</span>
                  </>
                ),
              },
              {
                id: 'new',
                label: (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Neues Kürzel</span>
                  </>
                ),
              },
              {
                id: 'teacher',
                label: (
                  <>
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Lehrkraft</span>
                  </>
                ),
              },
            ]}
          />
        </div>

        {error && (
          <div className="hbs-incident-banner p-3 text-xs sm:text-sm font-medium text-rose-900">
            {error}
          </div>
        )}

        {tab === 'existing' && (
          <form onSubmit={handleExistingSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="student-code-input"
                className="block text-xs font-semibold text-hbs-slate-dark mb-1.5"
              >
                Dein eindeutiges Schüler-Kürzel
              </label>
              <input
                id="student-code-input"
                type="text"
                value={existingCode}
                onChange={(e) => setExistingCode(e.target.value.toUpperCase())}
                placeholder="z. B. LUMU"
                maxLength={16}
                className="w-full min-h-[48px] px-4 rounded-xl border border-hbs-slate-border bg-white font-mono text-base font-bold uppercase tracking-widest text-hbs-slate-dark focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
              />
              <p className="text-[11px] text-hbs-slate-muted mt-1.5">
                Erste 2 Buchstaben Vorname + erste 2 Buchstaben Nachname (z. B. Lukas Müller → LUMU).
                Deine Klasse & dein gespeicherter Stand werden automatisch geladen.
              </p>
            </div>
            <KitButton type="submit" variant="primary" className="w-full" disabled={submitting}>
              <Compass className="w-4 h-4" />
              <span>{submitting ? 'Lade Reiseplan…' : 'Reise-Werkbank öffnen'}</span>
            </KitButton>
          </form>
        )}

        {tab === 'new' && (
          <form onSubmit={handleNewSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="student-fullname-input"
                  className="block text-xs font-semibold text-hbs-slate-dark mb-1.5"
                >
                  Vor- und Nachname
                </label>
                <input
                  id="student-fullname-input"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="z. B. Lukas Müller"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-hbs-slate-border bg-white text-sm text-hbs-slate-dark focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
                />
              </div>
              <div>
                <label
                  htmlFor="student-class-input"
                  className="block text-xs font-semibold text-hbs-slate-dark mb-1.5"
                >
                  Klasse (Pflicht)
                </label>
                <select
                  id="student-class-input"
                  value={selectedClassObj?.id || ''}
                  onChange={(e) => onSelectClass(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-semibold text-hbs-slate-dark focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
                >
                  {schoolClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedClassObj && (
              <div className="hbs-subcard p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-hbs-slate-dark">
                  Vorgaben für Klasse {selectedClassObj.name}:
                </span>
                <span className="font-mono-geist font-bold text-hbs-blue-dark">
                  {formatEur(selectedClassObj.maxBudgetEur)} · {selectedClassObj.personCount} Pers. ·{' '}
                  {formatDurationLabel(selectedClassObj.totalDays)}
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="student-partner-input"
                className="block text-xs font-semibold text-hbs-slate-dark mb-1.5"
              >
                Partner/in bei 2er-Teamarbeit (optional)
              </label>
              <input
                id="student-partner-input"
                type="text"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="z. B. Mia Weber (leer lassen bei Einzelarbeit)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-hbs-slate-border bg-white text-sm text-hbs-slate-dark focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
              />
            </div>

            {previewCode && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 flex items-center justify-between gap-2">
                <span className="text-xs font-medium">
                  Vorschau (bei Doppelung automatisch eindeutig):
                </span>
                <span className="font-mono font-bold text-sm tracking-widest bg-white px-2.5 py-1 rounded-lg border border-amber-200">
                  {previewCode}
                </span>
              </div>
            )}

            <KitButton type="submit" variant="teal" className="w-full" disabled={submitting}>
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Lege Kürzel an…' : 'Kürzel erstellen & loslegen'}</span>
            </KitButton>
          </form>
        )}

        {tab === 'teacher' && (
          <form onSubmit={handleTeacherSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="teacher-passcode-input"
                className="block text-xs font-semibold text-hbs-slate-dark mb-1.5"
              >
                Lehrkraft-Passwort
              </label>
              <input
                id="teacher-passcode-input"
                type="password"
                value={teacherPasscode}
                onChange={(e) => setTeacherPasscode(e.target.value)}
                placeholder="Passwort eingeben"
                className="w-full min-h-[48px] px-4 rounded-xl border border-hbs-slate-border bg-white text-sm text-hbs-slate-dark focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
              />
            </div>
            <KitButton type="submit" variant="dark" className="w-full">
              <GraduationCap className="w-4 h-4" />
              <span>Lehrkraft-Ansicht öffnen</span>
            </KitButton>
          </form>
        )}

        <div className="pt-3 border-t border-hbs-blue/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-hbs-slate-muted">
            Alternativ gespeicherte Projekt-Datei (.json) einlesen:
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
          />
          <KitButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Reiseplan (.json) laden</span>
          </KitButton>
        </div>
      </div>
    </div>
  );
};
