import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FileText,
  GraduationCap,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { LoginModal } from './components/auth/LoginModal';
import { PrintDossierScreen } from './components/dossier/PrintDossierScreen';
import {
  AppShellStarter,
  SkylineNavItem,
  SkylineToast,
} from './components/layout/AppShellStarter';
import { PresentationModeModal } from './components/presentation/PresentationModeModal';
import { Step1DestinationAndMap } from './components/student/Step1DestinationAndMap';
import { Step2PlanAndBudget } from './components/student/Step2PlanAndBudget';
import { Step3CheckAndExport } from './components/student/Step3CheckAndExport';
import {
  StudentStep,
  StudentWorkspaceShell,
} from './components/student/StudentWorkspaceShell';
import { TeacherDashboardScreen } from './components/teacher/TeacherDashboardScreen';
import { KitButton, KitModal } from './components/ui/Primitives';
import { WelcomeScreen } from './components/welcome/WelcomeScreen';
import {
  deleteSchoolClassFromCloud,
  deleteTripFromCloud,
  fetchAllTripsForTeacher,
  fetchSchoolClassesFromCloud,
  fetchTripByCodeFromCloud,
  saveSchoolClassToCloud,
  saveTripToCloud,
} from './lib/cloudSync';
import { isFirebaseConfigured } from './lib/firebase';
import {
  getOrCreateProjectForStudent,
  loadAllStoredProjects,
  loadCachedClassesList,
  resizeDaysForDuration,
  resolveClassConfig,
  saveAllStoredProjects,
  saveProject,
} from './lib/projectStorage';
import {
  calculateBudgetSummary,
  evaluateSimpleStudentChecks,
  formatEur,
} from './lib/realism';
import {
  AuthSession,
  clearAuthSession,
  loadAuthSession,
  saveStudentSession,
  saveTeacherSession,
} from './lib/studentAuth';
import {
  BudgetItem,
  DayActivity,
  SchoolClassConfig,
  TripDay,
  TripProject,
  TripStop,
} from './types/trip';

type SyncState = 'idle' | 'saving' | 'synced' | 'offline';

export function App() {
  const [auth, setAuth] = useState<AuthSession>(() => loadAuthSession());
  const [schoolClasses, setSchoolClasses] = useState<SchoolClassConfig[]>(() =>
    loadCachedClassesList()
  );
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => loadCachedClassesList()[0]?.id || '6a'
  );
  const [showWelcomeBeforeLogin, setShowWelcomeBeforeLogin] = useState<boolean>(true);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [presentationOpen, setPresentationOpen] = useState(false);

  const [activeStep, setActiveStep] = useState<StudentStep>(1);
  const [project, setProject] = useState<TripProject | null>(() => {
    const initial = loadAuthSession();
    const classes = loadCachedClassesList();
    if (initial.role === 'student' && initial.studentCode) {
      const cfg = resolveClassConfig(classes, initial.className);
      return getOrCreateProjectForStudent({
        studentCode: initial.studentCode,
        studentName: initial.studentName,
        className: initial.className,
        totalDays: cfg.totalDays,
      });
    }
    return null;
  });

  const [syncState, setSyncState] = useState<SyncState>(
    isFirebaseConfigured ? 'synced' : 'offline'
  );
  const syncTimerRef = useRef<number | null>(null);

  // Teacher state
  const [allProjectsMap, setAllProjectsMap] = useState<Record<string, TripProject>>(() =>
    loadAllStoredProjects()
  );
  const [inspectedProject, setInspectedProject] = useState<TripProject | null>(null);
  const [teacherLoading, setTeacherLoading] = useState(false);

  const [toasts, setToasts] = useState<SkylineToast[]>([]);

  const pushToast = (title: string, tone: SkylineToast['tone'] = 'teal') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  // Klassen-Liste (6a, 6b, 6c, ...) mit klassenscharfen Vorgaben beim Start laden
  useEffect(() => {
    fetchSchoolClassesFromCloud().then(({ classes }) => {
      setSchoolClasses(classes);
      setSelectedClassId((prev) =>
        classes.some((c) => c.id === prev) ? prev : classes[0]?.id || '6a'
      );
      setProject((prev) => {
        if (!prev) return prev;
        const cfg = resolveClassConfig(classes, prev.className);
        return {
          ...prev,
          days: resizeDaysForDuration(prev.days, cfg.totalDays),
        };
      });
    });
  }, []);

  const activeStudentConfig = useMemo(() => {
    if (project) {
      return resolveClassConfig(schoolClasses, project.className);
    }
    const sel = schoolClasses.find((c) => c.id === selectedClassId) || schoolClasses[0];
    return resolveClassConfig(schoolClasses, sel?.name);
  }, [project, schoolClasses, selectedClassId]);

  useEffect(() => {
    if (auth.role === 'student' && auth.studentCode) {
      fetchTripByCodeFromCloud(auth.studentCode).then(({ project: remote, cloudAvailable }) => {
        if (remote) {
          const cfg = resolveClassConfig(schoolClasses, remote.className);
          const synced = {
            ...remote,
            days: resizeDaysForDuration(remote.days, cfg.totalDays),
          };
          setProject(synced);
          setAllProjectsMap((prev) => ({ ...prev, [synced.studentCode]: synced }));
        }
        setSyncState(cloudAvailable ? 'synced' : 'offline');
      });
    } else if (auth.role === 'teacher') {
      setTeacherLoading(true);
      fetchAllTripsForTeacher()
        .then(({ projects, cloudAvailable }) => {
          setAllProjectsMap(projects);
          setSyncState(cloudAvailable ? 'synced' : 'offline');
        })
        .finally(() => setTeacherLoading(false));
    }
  }, [auth.role, auth.studentCode, schoolClasses]);

  const commitProject = (next: TripProject) => {
    const saved = saveProject(next);
    setProject(saved);
    setAllProjectsMap((prev) => ({ ...prev, [saved.studentCode]: saved }));

    if (isFirebaseConfigured) {
      setSyncState('saving');
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(async () => {
        const ok = await saveTripToCloud(saved);
        setSyncState(ok ? 'synced' : 'offline');
      }, 500);
    }
  };

  const handleLoginStudent = (loadedProject: TripProject, infoNote?: string) => {
    const cfg = resolveClassConfig(schoolClasses, loadedProject.className);
    const resized: TripProject = {
      ...loadedProject,
      days: resizeDaysForDuration(loadedProject.days, cfg.totalDays),
    };
    const savedLocal = saveProject(resized);
    const session = saveStudentSession(
      savedLocal.studentCode,
      savedLocal.studentName,
      savedLocal.className
    );
    setAuth(session);
    setProject(savedLocal);
    setActiveStep(1);
    setSyncState(isFirebaseConfigured ? 'synced' : 'offline');
    pushToast(
      infoNote || `Angemeldet als ${session.studentCode} (Klasse ${session.className})`,
      'teal'
    );
  };

  const handleLoginTeacher = () => {
    const session = saveTeacherSession();
    setAuth(session);
    setAllProjectsMap(loadAllStoredProjects());
    setInspectedProject(null);
    pushToast('Lehrkraft-Ansicht geöffnet', 'blue');
  };

  const handleImportOnLogin = (imported: TripProject) => {
    handleLoginStudent(imported, `Reiseplan ${imported.studentCode} geladen`);
  };

  const handleLogout = () => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const cleared = clearAuthSession();
    setAuth(cleared);
    setProject(null);
    setInspectedProject(null);
    setPresentationOpen(false);
    setShowWelcomeBeforeLogin(false);
  };

  const summary = useMemo(
    () => (project ? calculateBudgetSummary(project, activeStudentConfig) : null),
    [project, activeStudentConfig]
  );
  const ampelChecks = useMemo(
    () => (project ? evaluateSimpleStudentChecks(project, activeStudentConfig) : []),
    [project, activeStudentConfig]
  );

  if (!auth.role) {
    if (showWelcomeBeforeLogin) {
      return (
        <WelcomeScreen
          classConfig={activeStudentConfig}
          schoolClasses={schoolClasses}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          onStart={() => setShowWelcomeBeforeLogin(false)}
        />
      );
    }
    return (
      <LoginModal
        schoolClasses={schoolClasses}
        selectedClassId={selectedClassId}
        onSelectClass={setSelectedClassId}
        onLoginStudent={handleLoginStudent}
        onLoginTeacher={handleLoginTeacher}
        onImportProject={handleImportOnLogin}
        onShowWelcome={() => setShowWelcomeBeforeLogin(true)}
      />
    );
  }

  // TEACHER MODE (beibehalten mit voller Funktionalität)
  if (auth.role === 'teacher') {
    const projectList = Object.values(allProjectsMap).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    const inspectedClassConfig = inspectedProject
      ? resolveClassConfig(schoolClasses, inspectedProject.className)
      : undefined;

    const teacherNav: SkylineNavItem[] = [
      {
        id: 'teacher-list',
        label: 'Klassen-Übersicht',
        icon: <GraduationCap className="w-5 h-5" />,
        count: projectList.length,
      },
      ...(inspectedProject
        ? [
            {
              id: 'teacher-inspect',
              label: `Prüfung: ${inspectedProject.studentCode}`,
              icon: <FileText className="w-5 h-5" />,
              railDot: true,
            },
          ]
        : []),
    ];

    return (
      <>
        <AppShellStarter
          appName="Weltentdecker 6"
          appSubtitle="Lehrkraft-Auswertung"
          breadcrumb="HEIMBÜRGESCHULE KAHLA · GEOGRAFIE 6"
          pageTitle={
            inspectedProject
              ? `Reise-Dossier: ${inspectedProject.studentName} (${inspectedProject.studentCode})`
              : 'Klassen, Vorgaben & Schüler-Abgaben'
          }
          pageSubtitle="Klassen anlegen, Budget & Reisedauer klassenscharf festlegen und Dossiers prüfen."
          activeId={inspectedProject ? 'teacher-inspect' : 'teacher-list'}
          onNavigate={(id) => {
            if (id === 'teacher-list') setInspectedProject(null);
          }}
          navItems={teacherNav}
          user={{ name: 'Lehrkraft', role: 'Geografie Klasse 6', initials: 'LK' }}
          toasts={toasts}
          onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
          headerActions={
            <div className="flex flex-wrap items-center gap-2">
              <KitButton
                variant="secondary"
                size="sm"
                disabled={teacherLoading}
                onClick={async () => {
                  setTeacherLoading(true);
                  const [{ projects, cloudAvailable }, { classes }] = await Promise.all([
                    fetchAllTripsForTeacher(),
                    fetchSchoolClassesFromCloud(),
                  ]);
                  setAllProjectsMap(projects);
                  setSchoolClasses(classes);
                  setSyncState(cloudAvailable ? 'synced' : 'offline');
                  setTeacherLoading(false);
                  pushToast(
                    cloudAvailable ? 'Klassen & Stände aktualisiert' : 'Nur lokaler Stand verfügbar',
                    cloudAvailable ? 'teal' : 'amber'
                  );
                }}
              >
                <RefreshCw className={`w-4 h-4 ${teacherLoading ? 'animate-spin' : ''}`} />
                <span>Aktualisieren</span>
              </KitButton>
              {inspectedProject && (
                <KitButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setInspectedProject(null)}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Zurück zur Liste</span>
                </KitButton>
              )}
              <KitButton variant="dark" size="sm" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
                <span>Abmelden</span>
              </KitButton>
            </div>
          }
        >
          {inspectedProject && inspectedClassConfig ? (
            <PrintDossierScreen
              project={inspectedProject}
              classConfig={inspectedClassConfig}
              onNotify={pushToast}
              onOpenPresentation={() => setPresentationOpen(true)}
            />
          ) : (
            <TeacherDashboardScreen
              projects={projectList}
              schoolClasses={schoolClasses}
              onSaveClass={async (input) => {
                const { savedClass, cloudOk } = await saveSchoolClassToCloud(input);
                setSchoolClasses((prev) => {
                  const next = prev.filter((c) => c.id !== savedClass.id).concat(savedClass);
                  return next.sort((a, b) => a.name.localeCompare(b.name, 'de'));
                });
                pushToast(
                  cloudOk
                    ? `Klasse ${savedClass.name} gespeichert: ${formatEur(savedClass.maxBudgetEur)} · ${savedClass.totalDays} Tage`
                    : `Klasse ${savedClass.name} lokal gespeichert`,
                  cloudOk ? 'teal' : 'amber'
                );
              }}
              onDeleteClass={async (classId) => {
                const ok = await deleteSchoolClassFromCloud(classId);
                setSchoolClasses((prev) => prev.filter((c) => c.id !== classId));
                pushToast(ok ? 'Klasse entfernt' : 'Klasse lokal entfernt', 'amber');
              }}
              onImportProjects={async (loaded) => {
                const merged = { ...allProjectsMap };
                for (const item of loaded) {
                  merged[item.studentCode] = item;
                  await saveTripToCloud(item);
                }
                saveAllStoredProjects(merged);
                setAllProjectsMap(merged);
                pushToast(`${loaded.length} Projekt(e) importiert`, 'teal');
              }}
              onInspectProject={(p) => setInspectedProject(p)}
              onDeleteProject={async (code) => {
                const next = { ...allProjectsMap };
                delete next[code];
                saveAllStoredProjects(next);
                setAllProjectsMap(next);
                await deleteTripFromCloud(code);
                pushToast(`Eintrag ${code} entfernt`, 'amber');
              }}
              onSaveFeedback={async (code, feedback) => {
                const target = allProjectsMap[code];
                if (!target) return;
                const updated: TripProject = {
                  ...target,
                  teacherFeedback: feedback,
                  teacherFeedbackAt: feedback ? new Date().toISOString() : '',
                };
                const saved = saveProject(updated);
                setAllProjectsMap((prev) => ({ ...prev, [code]: saved }));
                setInspectedProject((prev) => (prev?.studentCode === code ? saved : prev));
                const cloudOk = await saveTripToCloud(saved);
                pushToast(
                  cloudOk
                    ? `Feedback für ${code} gespeichert`
                    : `Feedback lokal für ${code} gespeichert`,
                  cloudOk ? 'teal' : 'amber'
                );
              }}
              onChangeStudentClass={async (code, nextClassName) => {
                const target = allProjectsMap[code];
                if (!target) return;
                const cfg = resolveClassConfig(schoolClasses, nextClassName);
                const updated: TripProject = {
                  ...target,
                  className: nextClassName,
                  days: resizeDaysForDuration(target.days, cfg.totalDays),
                };
                const saved = saveProject(updated);
                setAllProjectsMap((prev) => ({ ...prev, [code]: saved }));
                const cloudOk = await saveTripToCloud(saved);
                pushToast(
                  cloudOk
                    ? `${code} nach Klasse ${nextClassName} verschoben`
                    : `${code} lokal nach Klasse ${nextClassName} verschoben`,
                  cloudOk ? 'teal' : 'amber'
                );
              }}
            />
          )}
        </AppShellStarter>

        {inspectedProject && inspectedClassConfig && (
          <PresentationModeModal
            isOpen={presentationOpen}
            onClose={() => setPresentationOpen(false)}
            project={inspectedProject}
            classConfig={inspectedClassConfig}
          />
        )}
      </>
    );
  }

  // STUDENT MODE: Ruhiges 3-Schritte-Vollbild-Layout ohne Doppel-Sidebar
  if (!project || !summary) return null;

  const totalDays = activeStudentConfig.totalDays;

  return (
    <>
      <StudentWorkspaceShell
        project={project}
        classConfig={activeStudentConfig}
        activeStep={activeStep}
        onSelectStep={setActiveStep}
        totalSpent={summary.totalSpent}
        remaining={summary.remaining}
        ampelChecks={ampelChecks}
        syncState={syncState}
        onOpenHelp={() => setHelpModalOpen(true)}
        onLogout={handleLogout}
        toasts={toasts}
        onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      >
        {activeStep === 1 && (
          <Step1DestinationAndMap
            project={project}
            classConfig={activeStudentConfig}
            onUpdateProjectMeta={(patch) => commitProject({ ...project, ...patch })}
            onAddStop={(stopData) => {
              const newStop: TripStop = {
                ...stopData,
                id: `stop-${Date.now()}`,
                order: project.stops.length + 1,
              };
              const maxNight = Math.max(0, totalDays - 1);
              // Unterkunft von der Karte automatisch für noch leere Tage dieser Etappe vorbelegen
              const nextDays =
                newStop.stayName.trim().length > 0
                  ? project.days.map((d) =>
                      d.dayNumber >= newStop.arrivalDay &&
                      d.dayNumber <= Math.min(newStop.departureDay, maxNight) &&
                      !d.accommodation.trim()
                        ? { ...d, accommodation: newStop.stayName }
                        : d
                    )
                  : project.days;
              commitProject({
                ...project,
                stops: [...project.stops, newStop],
                days: nextDays,
              });
              pushToast(`Station „${newStop.name}“ gespeichert`, 'teal');
            }}
            onRemoveStop={(stopId) => {
              const remaining = project.stops
                .filter((s) => s.id !== stopId)
                .map((s, idx) => ({ ...s, order: idx + 1 }));
              commitProject({ ...project, stops: remaining });
              pushToast('Station entfernt', 'amber');
            }}
            onUpdateStop={(stopId, patch) => {
              commitProject({
                ...project,
                stops: project.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)),
              });
            }}
            onNextStep={() => setActiveStep(2)}
          />
        )}

        {activeStep === 2 && (
          <Step2PlanAndBudget
            project={project}
            classConfig={activeStudentConfig}
            onUpdateDay={(dayNumber, patch: Partial<TripDay>) => {
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber === dayNumber ? { ...d, ...patch } : d
                ),
              });
            }}
            onApplyWeekStay={(startDay, endDay, stayText) => {
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber >= startDay && d.dayNumber <= endDay
                    ? { ...d, accommodation: stayText }
                    : d
                ),
              });
            }}
            onApplyWeekTransport={(startDay, endDay, transportText) => {
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber >= startDay && d.dayNumber <= endDay
                    ? { ...d, transportNote: transportText }
                    : d
                ),
              });
            }}
            onAddActivity={(dayNumber, actData: Omit<DayActivity, 'id'>) => {
              const newAct: DayActivity = {
                ...actData,
                id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              };
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber === dayNumber
                    ? { ...d, activities: [...d.activities, newAct] }
                    : d
                ),
              });
              pushToast(`Aktivität zu Tag ${dayNumber} hinzugefügt`, 'teal');
            }}
            onRemoveActivity={(dayNumber, activityId) => {
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber === dayNumber
                    ? { ...d, activities: d.activities.filter((a) => a.id !== activityId) }
                    : d
                ),
              });
            }}
            onAddBudgetItem={(itemData) => {
              const newItem: BudgetItem = {
                ...itemData,
                id: `budget-${Date.now()}`,
                createdAt: new Date().toISOString(),
              };
              commitProject({
                ...project,
                budgetItems: [newItem, ...project.budgetItems],
              });
              pushToast('Ausgabe im Kassenbuch gespeichert', 'teal');
            }}
            onDeleteBudgetItem={(id) => {
              commitProject({
                ...project,
                budgetItems: project.budgetItems.filter((b) => b.id !== id),
              });
              pushToast('Posten entfernt', 'amber');
            }}
            onPromoteCardToBudget={(card) => {
              if (card.category === 'destination') return;
              const newBudgetItem: BudgetItem = {
                id: `b-${Date.now()}`,
                title: card.title,
                category: card.category,
                unitPrice: card.estimatedPriceEur || 0,
                quantity: 1,
                quantityUnit: card.pricePerUnitNote || 'Pauschal',
                sourceNote: card.notes || 'Aus Merkzettel übernommen',
                sourceUrl: card.sourceUrl || undefined,
                linkedDay: card.assignedDay,
                createdAt: new Date().toISOString(),
              };
              commitProject({
                ...project,
                budgetItems: [newBudgetItem, ...project.budgetItems],
                researchCards: project.researchCards.map((c) =>
                  c.id === card.id ? { ...c, addedToBudget: true } : c
                ),
              });
              pushToast(`„${card.title}“ ins Kassenbuch übernommen`, 'teal');
            }}
            onPromoteCardToDay={(card, targetDay) => {
              const newAct: DayActivity = {
                id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                title: card.title,
                timeOfDay: 'Ganztags',
                notes: card.notes || card.sourceUrl || '',
                estimatedCostEur: card.estimatedPriceEur,
              };
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber === targetDay
                    ? { ...d, activities: [...d.activities, newAct] }
                    : d
                ),
                researchCards: project.researchCards.map((c) =>
                  c.id === card.id
                    ? { ...c, addedToPlanner: true, assignedDay: targetDay }
                    : c
                ),
              });
              pushToast(`„${card.title}“ in Tag ${targetDay} gelegt`, 'teal');
            }}
            onDeleteCard={(id) => {
              commitProject({
                ...project,
                researchCards: project.researchCards.filter((c) => c.id !== id),
              });
            }}
            onPrevStep={() => setActiveStep(1)}
            onNextStep={() => setActiveStep(3)}
          />
        )}

        {activeStep === 3 && (
          <Step3CheckAndExport
            project={project}
            classConfig={activeStudentConfig}
            ampelChecks={ampelChecks}
            onUpdateMotivation={(motivation) => commitProject({ ...project, motivation })}
            onJumpToStep={setActiveStep}
            onOpenPresentation={() => setPresentationOpen(true)}
            onImportProject={(imported) => commitProject(imported)}
            onNotify={pushToast}
          />
        )}
      </StudentWorkspaceShell>

      <KitModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Anleitung: So funktioniert Weltentdecker 6"
        subtitle="In 3 einfachen Schritten zur fertigen Reise"
      >
        <WelcomeScreen
          classConfig={activeStudentConfig}
          schoolClasses={schoolClasses}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          isModalOverlay
          onStart={() => setHelpModalOpen(false)}
        />
      </KitModal>

      <PresentationModeModal
        isOpen={presentationOpen}
        onClose={() => setPresentationOpen(false)}
        project={project}
        classConfig={activeStudentConfig}
      />
    </>
  );
}

export default App;
