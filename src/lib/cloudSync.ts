import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import {
  ensureFirebaseAuth,
  firestoreDb,
  isFirebaseConfigured,
} from './firebase';
import {
  createBlankProject,
  loadAllStoredProjects,
  loadCachedClassConfig,
  saveAllStoredProjects,
  saveCachedClassConfig,
  saveProject,
} from './projectStorage';
import { generateStudentCode } from './studentAuth';
import {
  ClassTripConfig,
  DEFAULT_CLASS_CONFIG,
  EMPTY_GEO_PROFILE,
  TripProject,
} from '../types/trip';

export const TRIPS_COLLECTION = 'georeiseplanung_trips';
export const SETTINGS_COLLECTION = 'georeiseplanung_settings';
export const CLASS_CONFIG_DOC_ID = 'classConfig';

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function normalizeRemoteTrip(raw: Record<string, unknown>, fallbackCode: string): TripProject {
  const code = String(raw.studentCode || fallbackCode).trim().toUpperCase();
  const rawDays = Array.isArray(raw.days) ? raw.days : [];
  const base = createBlankProject({
    studentCode: code,
    studentName: String(raw.studentName || code),
    className: String(raw.className || '6a'),
    totalDays: rawDays.length || DEFAULT_CLASS_CONFIG.totalDays,
  });

  const rawGeo =
    raw.geoProfile && typeof raw.geoProfile === 'object'
      ? (raw.geoProfile as Partial<TripProject['geoProfile']>)
      : {};
  return {
    ...base,
    ...(raw as Partial<TripProject>),
    studentCode: code,
    geoProfile: { ...EMPTY_GEO_PROFILE, ...rawGeo },
    days: rawDays.length > 0 ? (rawDays as TripProject['days']) : base.days,
    stops: Array.isArray(raw.stops) ? (raw.stops as TripProject['stops']) : [],
    budgetItems: Array.isArray(raw.budgetItems)
      ? (raw.budgetItems as TripProject['budgetItems'])
      : [],
    researchCards: Array.isArray(raw.researchCards)
      ? (raw.researchCards as TripProject['researchCards'])
      : [],
  };
}

export async function fetchClassConfigFromCloud(): Promise<{
  config: ClassTripConfig;
  cloudAvailable: boolean;
}> {
  const cached = loadCachedClassConfig();
  if (!isFirebaseConfigured || !firestoreDb) {
    return { config: cached, cloudAvailable: false };
  }

  try {
    const user = await ensureFirebaseAuth();
    if (!user) return { config: cached, cloudAvailable: false };

    const snap = await getDoc(doc(firestoreDb, SETTINGS_COLLECTION, CLASS_CONFIG_DOC_ID));
    if (snap.exists()) {
      const data = snap.data() as Partial<ClassTripConfig>;
      const normalized = saveCachedClassConfig({
        maxBudgetEur: Number(data.maxBudgetEur) || DEFAULT_CLASS_CONFIG.maxBudgetEur,
        totalDays: Number(data.totalDays) || DEFAULT_CLASS_CONFIG.totalDays,
        personCount: Number(data.personCount) || DEFAULT_CLASS_CONFIG.personCount,
        updatedAt: data.updatedAt,
      });
      return { config: normalized, cloudAvailable: true };
    }
    return { config: cached, cloudAvailable: true };
  } catch {
    return { config: cached, cloudAvailable: false };
  }
}

export async function saveClassConfigToCloud(
  config: ClassTripConfig
): Promise<{ saved: ClassTripConfig; cloudOk: boolean }> {
  const saved = saveCachedClassConfig({
    ...config,
    updatedAt: new Date().toISOString(),
  });

  if (!isFirebaseConfigured || !firestoreDb) {
    return { saved, cloudOk: false };
  }

  try {
    const user = await ensureFirebaseAuth();
    if (!user) return { saved, cloudOk: false };
    await setDoc(doc(firestoreDb, SETTINGS_COLLECTION, CLASS_CONFIG_DOC_ID), {
      maxBudgetEur: saved.maxBudgetEur,
      totalDays: saved.totalDays,
      personCount: saved.personCount,
      updatedAt: saved.updatedAt,
    });
    return { saved, cloudOk: true };
  } catch {
    return { saved, cloudOk: false };
  }
}

export async function resolveUniqueNewStudentCode(fullName: string): Promise<{
  code: string;
  wasCollisionAdjusted: boolean;
}> {
  const base = generateStudentCode(fullName).replace(/[^A-Z0-9_-]/g, '') || 'SCHU';
  const localAll = loadAllStoredProjects();

  const existsSomewhere = async (candidate: string): Promise<boolean> => {
    if (localAll[candidate]) return true;
    if (!isFirebaseConfigured || !firestoreDb) return false;
    try {
      const user = await ensureFirebaseAuth();
      if (!user) return false;
      const snap = await getDoc(doc(firestoreDb, TRIPS_COLLECTION, candidate));
      return snap.exists();
    } catch {
      return false;
    }
  };

  if (!(await existsSomewhere(base))) {
    return { code: base, wasCollisionAdjusted: false };
  }

  for (let i = 2; i <= 99; i++) {
    const candidate = `${base.slice(0, 20)}${i}`;
    if (!(await existsSomewhere(candidate))) {
      return { code: candidate, wasCollisionAdjusted: true };
    }
  }

  return {
    code: `${base.slice(0, 14)}${Date.now().toString().slice(-4)}`,
    wasCollisionAdjusted: true,
  };
}

export async function fetchTripByCodeFromCloud(
  studentCode: string
): Promise<{ project: TripProject | null; cloudAvailable: boolean }> {
  const cleanCode = studentCode.trim().toUpperCase();
  const localAll = loadAllStoredProjects();

  if (!isFirebaseConfigured || !firestoreDb) {
    return { project: localAll[cleanCode] || null, cloudAvailable: false };
  }

  try {
    const user = await ensureFirebaseAuth();
    if (!user) {
      return { project: localAll[cleanCode] || null, cloudAvailable: false };
    }

    const snap = await getDoc(doc(firestoreDb, TRIPS_COLLECTION, cleanCode));
    if (snap.exists()) {
      const normalized = normalizeRemoteTrip(snap.data() as Record<string, unknown>, cleanCode);
      saveProject(normalized);
      return { project: normalized, cloudAvailable: true };
    }

    if (localAll[cleanCode]) {
      await saveTripToCloud(localAll[cleanCode]);
      return { project: localAll[cleanCode], cloudAvailable: true };
    }

    return { project: null, cloudAvailable: true };
  } catch {
    return { project: localAll[cleanCode] || null, cloudAvailable: false };
  }
}

export async function saveTripToCloud(project: TripProject): Promise<boolean> {
  if (!isFirebaseConfigured || !firestoreDb) return false;

  try {
    const user = await ensureFirebaseAuth();
    if (!user) return false;

    const cleanCode = project.studentCode.trim().toUpperCase();
    const nowIso = new Date().toISOString();

    const payload = stripUndefinedDeep({
      ...project,
      studentCode: cleanCode,
      ownerUid: project.ownerUid || user.uid,
      createdAt: project.createdAt || nowIso,
      updatedAt: nowIso,
    });

    await setDoc(doc(firestoreDb, TRIPS_COLLECTION, cleanCode), payload);
    return true;
  } catch {
    return false;
  }
}

export async function fetchAllTripsForTeacher(): Promise<{
  projects: Record<string, TripProject>;
  cloudAvailable: boolean;
}> {
  const localAll = loadAllStoredProjects();
  if (!isFirebaseConfigured || !firestoreDb) {
    return { projects: localAll, cloudAvailable: false };
  }

  try {
    const user = await ensureFirebaseAuth();
    if (!user) {
      return { projects: localAll, cloudAvailable: false };
    }

    const snapshot = await getDocs(collection(firestoreDb, TRIPS_COLLECTION));
    const merged: Record<string, TripProject> = { ...localAll };
    snapshot.forEach((d) => {
      const normalized = normalizeRemoteTrip(d.data() as Record<string, unknown>, d.id);
      merged[normalized.studentCode] = normalized;
    });
    saveAllStoredProjects(merged);
    return { projects: merged, cloudAvailable: true };
  } catch {
    return { projects: localAll, cloudAvailable: false };
  }
}

export async function deleteTripFromCloud(studentCode: string): Promise<boolean> {
  if (!isFirebaseConfigured || !firestoreDb) return false;
  try {
    const user = await ensureFirebaseAuth();
    if (!user) return false;
    await deleteDoc(doc(firestoreDb, TRIPS_COLLECTION, studentCode.trim().toUpperCase()));
    return true;
  } catch {
    return false;
  }
}
