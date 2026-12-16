import {
  EMPTY_GEO_PROFILE,
  TripDay,
  TripProject,
  TRIP_CONSTRAINTS,
} from '../types/trip';

const PROJECTS_STORAGE_KEY = 'hbs_geo_trip_projects_v1';

export function createEmptyDays(): TripDay[] {
  return Array.from({ length: TRIP_CONSTRAINTS.TOTAL_DAYS }, (_, idx) => ({
    dayNumber: idx + 1,
    accommodation: '',
    transportNote: '',
    activities: [],
    dayNote: '',
  }));
}

export function createBlankProject(params: {
  studentCode: string;
  studentName: string;
  partnerName?: string;
  className?: string;
}): TripProject {
  const code = params.studentCode.trim().toUpperCase() || 'GAST';
  return {
    id: `trip-${code}-${Date.now()}`,
    studentCode: code,
    studentName: params.studentName.trim() || code,
    partnerName: params.partnerName?.trim() || '',
    className: params.className?.trim() || '6a',
    groupMembers: '2 Erwachsene, 2 Kinder (Klasse 6)',
    tripTitle: '',
    startOrigin: 'Kahla / Jena',
    travelSeason: 'Sommerferien (21 Tage)',
    motivation: '',
    geoProfile: { ...EMPTY_GEO_PROFILE },
    teacherFeedback: '',
    stops: [],
    days: createEmptyDays(),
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
}): TripProject {
  const code = params.studentCode.trim().toUpperCase();
  const all = loadAllStoredProjects();
  const existing = all[code];
  if (existing && Array.isArray(existing.days) && existing.days.length === TRIP_CONSTRAINTS.TOTAL_DAYS) {
    return existing;
  }
  const fresh = createBlankProject(params);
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
  });
  return {
    ...base,
    ...parsed,
    days:
      parsed.days.length === TRIP_CONSTRAINTS.TOTAL_DAYS
        ? parsed.days
        : base.days,
    stops: Array.isArray(parsed.stops) ? parsed.stops : [],
    budgetItems: Array.isArray(parsed.budgetItems) ? parsed.budgetItems : [],
    researchCards: Array.isArray(parsed.researchCards) ? parsed.researchCards : [],
  };
}
