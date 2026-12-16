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
  loadCachedClassesList,
  saveAllStoredProjects,
  saveCachedClassConfig,
  saveCachedClassesList,
  saveProject,
} from './projectStorage';
import { generateStudentCode } from './studentAuth';
import {
  ClassTripConfig,
  createDefaultClassesList,
  DEFAULT_CLASS_CONFIG,
  EMPTY_GEO_PROFILE,
  normalizeClassId,
  SchoolClassConfig,
  TripProject,
} from '../types/trip';

export const TRIPS_COLLECTION = 'georeiseplanung_trips';
export const SETTINGS_COLLECTION = 'georeiseplanung_settings';
export const CLASSES_COLLECTION = 'georeiseplanung_classes';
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

function normalizeSchoolClass(raw: Record<string, unknown>, fallbackId: string): SchoolClassConfig {
  const rawName = String(raw.name || fallbackId).trim().slice(0, 24) || '6a';
  const id = normalizeClassId(String(raw.id || fallbackId || rawName)) || '6a';
  return {
    id,
    name: rawName,
    maxBudgetEur: Math.max(
      100,
      Math.min(250000, Number(raw.maxBudgetEur) || DEFAULT_CLASS_CONFIG.maxBudgetEur)
    ),
    totalDays: Math.max(
      1,
      Math.min(60, Math.round(Number(raw.totalDays) || DEFAULT_CLASS_CONFIG.totalDays))
    ),
    personCount: Math.max(
      1,
      Math.min(20, Math.round(Number(raw.personCount) || DEFAULT_CLASS_CONFIG.personCount))
    ),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

/**
 * Lädt alle klassenscharfen Klassen-Konfigurationen aus Firestore (`georeiseplanung_classes`).
 * Falls noch keine Klassen existieren, werden automatisch `6a`, `6b` und `6c` angelegt.
 */
export async function fetchSchoolClassesFromCloud(): Promise<{
  classes: SchoolClassConfig[];
  cloudAvailable: boolean;
}> {
  const cached = loadCachedClassesList();
  if (!isFirebaseConfigured || !firestoreDb) {
    return { classes: cached, cloudAvailable: false };
  }

  try {
    const user = await ensureFirebaseAuth();
    if (!user) return { classes: cached, cloudAvailable: false };

    const snapshot = await getDocs(collection(firestoreDb, CLASSES_COLLECTION));
    if (snapshot.empty) {
      const defaults = createDefaultClassesList();
      await Promise.all(
        defaults.map((cls) =>
          setDoc(doc(firestoreDb!, CLASSES_COLLECTION, cls.id), {
            id: cls.id,
            name: cls.name,
            maxBudgetEur: cls.maxBudgetEur,
            totalDays: cls.totalDays,
            personCount: cls.personCount,
            createdAt: cls.createdAt,
            updatedAt: cls.updatedAt,
          })
        )
      );
      const saved = saveCachedClassesList(defaults);
      return { classes: saved, cloudAvailable: true };
    }

    const remoteList: SchoolClassConfig[] = [];
    snapshot.forEach((d) => {
      remoteList.push(normalizeSchoolClass(d.data() as Record<string, unknown>, d.id));
    });

    // Sicherstellen, dass 6a, 6b, 6c vorhanden sind, falls nicht explizit gelöscht?
    // Wenn mindestens 1 Klasse existiert, übernehmen wir genau den Datenbank-Stand.
    const saved = saveCachedClassesList(remoteList);
    return { classes: saved, cloudAvailable: true };
  } catch {
    return { classes: cached, cloudAvailable: false };
  }
}

export async function saveSchoolClassToCloud(input: {
  id?: string;
  name: string;
  maxBudgetEur: number;
  totalDays: number;
  personCount: number;
  createdAt?: string;
}): Promise<{ savedClass: SchoolClassConfig; cloudOk: boolean }> {
  const cleanName = input.name.trim().slice(0, 24) || '6a';
  const classId = normalizeClassId(input.id || cleanName) || '6a';
  const nowIso = new Date().toISOString();

  const normalized: SchoolClassConfig = {
    id: classId,
    name: cleanName,
    maxBudgetEur: Math.max(
      100,
      Math.min(250000, Math.round(Number(input.maxBudgetEur) || DEFAULT_CLASS_CONFIG.maxBudgetEur))
    ),
    totalDays: Math.max(
      1,
      Math.min(60, Math.round(Number(input.totalDays) || DEFAULT_CLASS_CONFIG.totalDays))
    ),
    personCount: Math.max(
      1,
      Math.min(20, Math.round(Number(input.personCount) || DEFAULT_CLASS_CONFIG.personCount))
    ),
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  };

  const current = loadCachedClassesList().filter((c) => c.id !== classId);
  saveCachedClassesList([...current, normalized]);

  if (!isFirebaseConfigured || !firestoreDb) {
    return { savedClass: normalized, cloudOk: false };
  }

  try {
    const user = await ensureFirebaseAuth();
    if (!user) return { savedClass: normalized, cloudOk: false };

    await setDoc(doc(firestoreDb, CLASSES_COLLECTION, classId), {
      id: normalized.id,
      name: normalized.name,
      maxBudgetEur: normalized.maxBudgetEur,
      totalDays: normalized.totalDays,
      personCount: normalized.personCount,
      createdAt: normalized.createdAt,
      updatedAt: normalized.updatedAt,
    });
    return { savedClass: normalized, cloudOk: true };
  } catch {
    return { savedClass: normalized, cloudOk: false };
  }
}

export async function deleteSchoolClassFromCloud(classId: string): Promise<boolean> {
  const cleanId = normalizeClassId(classId);
  if (!cleanId) return false;

  const remaining = loadCachedClassesList().filter((c) => c.id !== cleanId);
  saveCachedClassesList(remaining);

  if (!isFirebaseConfigured || !firestoreDb) return false;
  try {
    const user = await ensureFirebaseAuth();
    if (!user) return false;
    await deleteDoc(doc(firestoreDb, CLASSES_COLLECTION, cleanId));
    return true;
  } catch {
    return false;
  }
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
