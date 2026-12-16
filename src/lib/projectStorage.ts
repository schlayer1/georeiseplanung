import {
  ClassTripConfig,
  createDefaultClassesList,
  DEFAULT_CLASS_CONFIG,
  EMPTY_GEO_PROFILE,
  normalizeClassId,
  SchoolClassConfig,
  TripDay,
  TripProject,
  TRIP_CONSTRAINTS,
} from '../types/trip';

const PROJECTS_STORAGE_KEY = 'hbs_geo_trip_projects_v1';
const CLASS_CONFIG_STORAGE_KEY = 'hbs_geo_trip_class_config_v1';
const CLASSES_LIST_STORAGE_KEY = 'hbs_geo_trip_classes_v1';

export function createEmptyDays(totalDays: number = TRIP_CONSTRAINTS.TOTAL_DAYS): TripDay[] {
  const safeDays = Math.max(1, Math.min(60, Math.round(totalDays)));
  return Array.from({ length: safeDays }, (_, idx) => ({
    dayNumber: idx + 1,
    accommodation: '',
    transportNote: '',
    activities: [],
    dayNote: '',
  }));
}

export function resizeDaysForDuration(days: TripDay[], totalDays: number): TripDay[] {
  const safeDays = Math.max(1, Math.min(60, Math.round(totalDays)));
  const byNumber = new Map<number, TripDay>();
  for (const d of days) {
    byNumber.set(d.dayNumber, d);
  }
  return Array.from({ length: safeDays }, (_, idx) => {
    const num = idx + 1;
    return (
      byNumber.get(num) || {
        dayNumber: num,
        accommodation: '',
        transportNote: '',
        activities: [],
        dayNote: '',
      }
    );
  });
}

export function loadCachedClassConfig(): ClassTripConfig {
  try {
    const raw = localStorage.getItem(CLASS_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CLASS_CONFIG };
    const parsed = JSON.parse(raw) as Partial<ClassTripConfig>;
    return {
      maxBudgetEur: Math.max(
        100,
        Math.min(250000, Number(parsed.maxBudgetEur) || DEFAULT_CLASS_CONFIG.maxBudgetEur)
      ),
      totalDays: Math.max(
        1,
        Math.min(60, Math.round(Number(parsed.totalDays) || DEFAULT_CLASS_CONFIG.totalDays))
      ),
      personCount: Math.max(
        1,
        Math.min(20, Math.round(Number(parsed.personCount) || DEFAULT_CLASS_CONFIG.personCount))
      ),
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return { ...DEFAULT_CLASS_CONFIG };
  }
}

export function saveCachedClassConfig(config: ClassTripConfig): ClassTripConfig {
  const normalized: ClassTripConfig = {
    maxBudgetEur: Math.max(
      100,
      Math.min(250000, Number(config.maxBudgetEur) || DEFAULT_CLASS_CONFIG.maxBudgetEur)
    ),
    totalDays: Math.max(
      1,
      Math.min(60, Math.round(Number(config.totalDays) || DEFAULT_CLASS_CONFIG.totalDays))
    ),
    personCount: Math.max(
      1,
      Math.min(20, Math.round(Number(config.personCount) || DEFAULT_CLASS_CONFIG.personCount))
    ),
    updatedAt: config.updatedAt || new Date().toISOString(),
  };
  localStorage.setItem(CLASS_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function loadCachedClassesList(): SchoolClassConfig[] {
  try {
    const raw = localStorage.getItem(CLASSES_LIST_STORAGE_KEY);
    if (!raw) return createDefaultClassesList();
    const parsed = JSON.parse(raw) as SchoolClassConfig[];
    if (!Array.isArray(parsed) || parsed.length === 0) return createDefaultClassesList();
    return parsed
      .map((item) => ({
        id: normalizeClassId(item.id || item.name || '6a') || '6a',
        name: (item.name || item.id || '6a').trim().slice(0, 24),
        maxBudgetEur: Math.max(
          100,
          Math.min(250000, Number(item.maxBudgetEur) || DEFAULT_CLASS_CONFIG.maxBudgetEur)
        ),
        totalDays: Math.max(
          1,
          Math.min(60, Math.round(Number(item.totalDays) || DEFAULT_CLASS_CONFIG.totalDays))
        ),
        personCount: Math.max(
          1,
          Math.min(20, Math.round(Number(item.personCount) || DEFAULT_CLASS_CONFIG.personCount))
        ),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'de'));
  } catch {
    return createDefaultClassesList();
  }
}

export function saveCachedClassesList(list: SchoolClassConfig[]): SchoolClassConfig[] {
  const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  localStorage.setItem(CLASSES_LIST_STORAGE_KEY, JSON.stringify(sorted));
  return sorted;
}

export function resolveClassConfig(
  classesList: SchoolClassConfig[],
  className?: string
): ClassTripConfig {
  const targetId = normalizeClassId(className || '');
  const found =
    classesList.find(
      (c) => c.id === targetId || c.name.trim().toLowerCase() === (className || '').trim().toLowerCase()
    ) || classesList[0];
  if (!found) return { ...DEFAULT_CLASS_CONFIG };
  return {
    maxBudgetEur: found.maxBudgetEur,
    totalDays: found.totalDays,
    personCount: found.personCount,
    updatedAt: found.updatedAt,
  };
}

export function createBlankProject(params: {
  studentCode: string;
  studentName: string;
  partnerName?: string;
  className?: string;
  totalDays?: number;
}): TripProject {
  const code = params.studentCode.trim().toUpperCase() || 'GAST';
  const totalDays = params.totalDays || TRIP_CONSTRAINTS.TOTAL_DAYS;
  return {
    id: `trip-${code}-${Date.now()}`,
    studentCode: code,
    studentName: params.studentName.trim() || code,
    partnerName: params.partnerName?.trim() || '',
    className: params.className?.trim() || '6a',
    groupMembers: '2 Erwachsene, 2 Kinder (Klasse 6)',
    tripTitle: '',
    startOrigin: 'Kahla / Jena',
    travelSeason: `Ferien (${totalDays} Tage)`,
    motivation: '',
    geoProfile: { ...EMPTY_GEO_PROFILE },
    teacherFeedback: '',
    stops: [],
    days: createEmptyDays(totalDays),
    budgetItems: [],
    researchCards: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadAllStoredProjects(): Record<string, TripProject> {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, TripProject>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getOrCreateProjectForStudent(params: {
  studentCode: string;
  studentName: string;
  className?: string;
  totalDays?: number;
}): TripProject {
  const code = params.studentCode.trim().toUpperCase();
  const targetDays = params.totalDays || TRIP_CONSTRAINTS.TOTAL_DAYS;
  const all = loadAllStoredProjects();
  const existing = all[code];
  if (existing && Array.isArray(existing.days)) {
    return {
      ...existing,
      days: resizeDaysForDuration(existing.days, targetDays),
    };
  }
  const fresh = createBlankProject({ ...params, totalDays: targetDays });
  all[code] = fresh;
  saveAllStoredProjects(all);
  return fresh;
}

export function saveProject(project: TripProject): TripProject {
  const updated: TripProject = {
    ...project,
    studentCode: project.studentCode.trim().toUpperCase(),
    updatedAt: new Date().toISOString(),
  };
  const all = loadAllStoredProjects();
  all[updated.studentCode] = updated;
  saveAllStoredProjects(all);
  return updated;
}

export function saveAllStoredProjects(all: Record<string, TripProject>): void {
  localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(all));
}

export function exportProjectAsJsonFile(project: TripProject): void {
  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeCode = (project.studentCode || 'REISE').replace(/[^A-Z0-9_-]/gi, '');
  link.href = url;
  link.download = `Reiseplan_${safeCode}_Klasse6.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedProjectJson(rawText: string): TripProject {
  const parsed = JSON.parse(rawText) as Partial<TripProject>;
  if (!parsed || typeof parsed !== 'object' || !parsed.studentCode || !Array.isArray(parsed.days)) {
    throw new Error('Diese Datei ist kein gültiger Reiseplan-Export (.json).');
  }
  const base = createBlankProject({
    studentCode: String(parsed.studentCode),
    studentName: String(parsed.studentName || parsed.studentCode),
    className: String(parsed.className || '6a'),
    totalDays: parsed.days.length || TRIP_CONSTRAINTS.TOTAL_DAYS,
  });
  return {
    ...base,
    ...parsed,
    days: parsed.days.length > 0 ? parsed.days : base.days,
    stops: Array.isArray(parsed.stops) ? parsed.stops : [],
    budgetItems: Array.isArray(parsed.budgetItems) ? parsed.budgetItems : [],
    researchCards: Array.isArray(parsed.researchCards) ? parsed.researchCards : [],
  };
}
