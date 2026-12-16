import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  GraduationCap,
  HelpCircle,
  LogOut,
  Map as MapIcon,
  Presentation,
  RefreshCw,
  Save,
  Wallet,
} from 'lucide-react';
import { LoginModal } from './components/auth/LoginModal';
import { BudgetLedgerScreen } from './components/budget/BudgetLedgerScreen';
import { PrintDossierScreen } from './components/dossier/PrintDossierScreen';
import {
  AppShellStarter,
  SkylineNavItem,
  SkylineSearchItem,
  SkylineStatusItem,
  SkylineToast,
} from './components/layout/AppShellStarter';
import { InteractiveRouteMap } from './components/map/InteractiveRouteMap';
import { OverviewRealismScreen } from './components/overview/OverviewRealismScreen';
import { ThreeWeekPlannerScreen } from './components/planner/ThreeWeekPlannerScreen';
import { PresentationModeModal } from './components/presentation/PresentationModeModal';
import { ResearchShelfScreen } from './components/research/ResearchShelfScreen';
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
  exportProjectAsJsonFile,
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
  evaluateRealism,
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
  formatDurationLabel,
  ResearchCard,
  SchoolClassConfig,
  TripDay,
  TripProject,
  TripStop,
} from './types/trip';

type StudentScreen = 'overview' | 'map' | 'research' | 'planner' | 'budget' | 'dossier';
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

  const [activeScreen, setActiveScreen] = useState<StudentScreen>('overview');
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
    setActiveScreen('overview');
    setSyncState(isFirebaseConfigured ? 'synced' : 'offline');
    pushToast(infoNote || `Angemeldet als ${session.studentCode} (Klasse ${session.className})`, 'teal');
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
  const realism = useMemo(
    () => (project ? evaluateRealism(project, activeStudentConfig) : null),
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

  // TEACHER MODE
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
                pushToast(
                  ok ? `Klasse entfernt` : `Klasse lokal entfernt`,
                  'amber'
                );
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

  // STUDENT MODE
  if (!project || !summary || !realism) return null;

  const totalDays = activeStudentConfig.totalDays;
  const plannedDaysCount = project.days.filter(
    (d) => d.activities.length > 0 || d.accommodation.trim()
  ).length;
  const openProblems = realism.checks.filter(
    (c) => c.severity === 'fail' || c.severity === 'warn'
  ).length;

  const navItems: SkylineNavItem[] = [
    {
      id: 'overview',
      label: 'Übersicht & Check',
      icon: <Compass className="w-5 h-5" />,
      glowBadge: openProblems > 0 ? openProblems : undefined,
      railDot: openProblems > 0,
    },
    {
      id: 'map',
      label: 'Karte & Route',
      icon: <MapIcon className="w-5 h-5" />,
      count: project.stops.length,
    },
    {
      id: 'research',
      label: 'Recherche & Ideen',
      icon: <BookOpen className="w-5 h-5" />,
      count: project.researchCards.length,
    },
    {
      id: 'planner',
      label: 'Tagesplan',
      icon: <CalendarDays className="w-5 h-5" />,
      count: plannedDaysCount,
    },
    {
      id: 'budget',
      label: 'Kassenbuch',
      icon: <Wallet className="w-5 h-5" />,
      count: project.budgetItems.length,
    },
    {
      id: 'dossier',
      label: 'Reise-Dossier',
      icon: <FileText className="w-5 h-5" />,
    },
  ];

  const statusItems: SkylineStatusItem[] = [
    {
      id: 'st-budget',
      label: 'Restbudget',
      value: formatEur(summary.remaining),
      tone: summary.remaining < 0 ? 'amber' : 'teal',
      onClick: () => setActiveScreen('budget'),
    },
    {
      id: 'st-days',
      label: 'Tage geplant',
      value: `${plannedDaysCount}/${totalDays}`,
      tone: plannedDaysCount >= Math.max(1, Math.round(totalDays * 0.85)) ? 'teal' : 'blue',
      onClick: () => setActiveScreen('planner'),
    },
    {
      id: 'st-realism',
      label: 'Realismus',
      value: `${realism.scorePercent} %`,
      tone: realism.statusTone === 'healthy' ? 'teal' : 'amber',
      onClick: () => setActiveScreen('overview'),
    },
  ];

  const searchItems: SkylineSearchItem[] = [
    ...project.stops.map((s) => ({
      id: `stop-${s.id}`,
      title: s.name,
      subtitle: `${s.country} · Tag ${s.arrivalDay}–${s.departureDay}`,
      group: 'Etappe',
      onSelect: () => setActiveScreen('map'),
    })),
    ...project.budgetItems.map((b) => ({
      id: `budget-${b.id}`,
      title: b.title,
      subtitle: formatEur(b.unitPrice * b.quantity),
      group: 'Kassenbuch',
      onSelect: () => setActiveScreen('budget'),
    })),
    ...project.researchCards.map((c) => ({
      id: `card-${c.id}`,
      title: c.title,
      subtitle: c.notes || c.sourceUrl || 'Merkzettel',
      group: 'Fundstück',
      onSelect: () => setActiveScreen('research'),
    })),
  ];

  const screenTitles: Record<StudentScreen, { title: string; subtitle: string }> = {
    overview: {
      title: 'Projekt-Cockpit & Realismus-Check',
      subtitle: `${formatEur(activeStudentConfig.maxBudgetEur)} · ${activeStudentConfig.personCount} Personen · ${formatDurationLabel(totalDays)} – Plane selbstständig und prüfe deine Logik.`,
    },
    map: {
      title: 'Interaktive Weltkarte & Verkehrsmittel',
      subtitle: 'Wähle Start, Reiseziele und Transportmittel zwischen deinen Etappen.',
    },
    research: {
      title: 'Recherche-Regal & Fundstück-Sammlung',
      subtitle: 'Recherchiere reale Preise in geprüften Quellen und sammle deine Fundstücke.',
    },
    planner: {
      title: `Reiseplaner (${formatDurationLabel(totalDays)})`,
      subtitle: 'Plane Stationen, Schlafplätze, Wege und Unternehmungen für jeden Tag.',
    },
    budget: {
      title: `Kassenbuch & ${formatEur(activeStudentConfig.maxBudgetEur)}-Budget-Waage`,
      subtitle: 'Berechne jeden Kostenpunkt transparent mit Einzelpreis × Anzahl.',
    },
    dossier: {
      title: 'Druckfertiges Reise-Dossier (PDF)',
      subtitle: 'Deine fertige Präsentations- und Abgabeübersicht für den Geografie-Unterricht.',
    },
  };

  const initials = project.studentCode.slice(0, 2).toUpperCase();

  return (
    <>
      <AppShellStarter
        appName="Weltentdecker 6"
        appSubtitle={`Kürzel: ${project.studentCode}`}
        breadcrumb={`GEOGRAFIE KLASSE ${project.className.toUpperCase()} · REISEPLANUNG`}
        pageTitle={screenTitles[activeScreen].title}
        pageSubtitle={screenTitles[activeScreen].subtitle}
        activeId={activeScreen}
        onNavigate={(id) => setActiveScreen(id as StudentScreen)}
        navItems={navItems}
        statusItems={statusItems}
        searchItems={searchItems}
        user={{
          name: project.partnerName
            ? `${project.studentName} & ${project.partnerName}`
            : project.studentName,
          role: `Klasse ${project.className} · ${project.studentCode}`,
          initials,
        }}
        onOpenSettings={() => setHelpModalOpen(true)}
        toasts={toasts}
        onDismissToast={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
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
                  ? 'Cloud gespeichert'
                  : syncState === 'saving'
                  ? 'Speichert…'
                  : 'Lokal gespeichert'}
              </span>
            </span>

            <KitButton variant="action" size="sm" onClick={() => setPresentationOpen(true)}>
              <Presentation className="w-4 h-4" />
              <span>Präsentation</span>
            </KitButton>

            <KitButton variant="secondary" size="sm" onClick={() => setHelpModalOpen(true)}>
              <HelpCircle className="w-4 h-4" />
              <span>So funktioniert’s</span>
            </KitButton>

            <KitButton
              variant="secondary"
              size="sm"
              onClick={() => {
                exportProjectAsJsonFile(project);
                pushToast('Reiseplan als Datei gesichert!', 'teal');
              }}
            >
              <Save className="w-4 h-4" />
              <span>Export</span>
            </KitButton>

            <KitButton variant="dark" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              <span>Abmelden</span>
            </KitButton>
          </div>
        }
      >
        {activeScreen === 'overview' && (
          <OverviewRealismScreen
            project={project}
            classConfig={activeStudentConfig}
            onUpdateProjectMeta={(patch) => commitProject({ ...project, ...patch })}
            onNavigate={(tab) => setActiveScreen(tab as StudentScreen)}
            onOpenPresentation={() => setPresentationOpen(true)}
          />
        )}

        {activeScreen === 'map' && (
          <InteractiveRouteMap
            stops={project.stops}
            totalDays={totalDays}
            onAddStop={(stopData) => {
              const newStop: TripStop = {
                ...stopData,
                id: `stop-${Date.now()}`,
                order: project.stops.length + 1,
              };
              commitProject({
                ...project,
                stops: [...project.stops, newStop],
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
          />
        )}

        {activeScreen === 'research' && (
          <ResearchShelfScreen
            cards={project.researchCards}
            totalDays={totalDays}
            onAddCard={(cardData) => {
              const nextCard: ResearchCard = {
                ...cardData,
                id: `card-${Date.now()}`,
                addedToBudget: false,
                addedToPlanner: false,
                createdAt: new Date().toISOString(),
              };
              commitProject({
                ...project,
                researchCards: [nextCard, ...project.researchCards],
              });
              pushToast('Fundstück gemerkt', 'teal');
            }}
            onDeleteCard={(id) => {
              commitProject({
                ...project,
                researchCards: project.researchCards.filter((c) => c.id !== id),
              });
            }}
            onPromoteToBudget={(card) => {
              if (card.category === 'destination') return;
              const newBudgetItem: BudgetItem = {
                id: `b-${Date.now()}`,
                title: card.title,
                category: card.category,
                unitPrice: card.estimatedPriceEur || 0,
                quantity: 1,
                quantityUnit: card.pricePerUnitNote || 'Pauschal',
                sourceNote: card.notes || 'Aus Recherche übernommen',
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
            onPromoteToPlanner={(card, targetDay) => {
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
          />
        )}

        {activeScreen === 'planner' && (
          <ThreeWeekPlannerScreen
            days={project.days}
            stops={project.stops}
            classConfig={activeStudentConfig}
            onUpdateDay={(dayNumber, patch: Partial<TripDay>) => {
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber === dayNumber ? { ...d, ...patch } : d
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
            onCopyAccommodationForward={(fromDay, countDays) => {
              const source = project.days.find((d) => d.dayNumber === fromDay);
              if (!source || !source.accommodation.trim()) return;
              const maxNight = Math.max(1, totalDays - 1);
              const maxTargetDay = Math.min(maxNight, fromDay + countDays);
              commitProject({
                ...project,
                days: project.days.map((d) =>
                  d.dayNumber > fromDay && d.dayNumber <= maxTargetDay && !d.accommodation.trim()
                    ? { ...d, accommodation: source.accommodation }
                    : d
                ),
              });
              pushToast(`Unterkunft bis Tag ${maxTargetDay} übernommen`, 'teal');
            }}
          />
        )}

        {activeScreen === 'budget' && (
          <BudgetLedgerScreen
            project={project}
            classConfig={activeStudentConfig}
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
          />
        )}

        {activeScreen === 'dossier' && (
          <PrintDossierScreen
            project={project}
            classConfig={activeStudentConfig}
            onImportProject={(imported) => {
              commitProject(imported);
            }}
            onNotify={pushToast}
            onOpenPresentation={() => setPresentationOpen(true)}
          />
        )}
      </AppShellStarter>

      <KitModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Anleitung: So funktioniert Weltentdecker 6"
        subtitle="Alle 5 Schritte im Überblick"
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
