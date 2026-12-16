export type UserRole = 'student' | 'teacher' | null;

export interface AuthSession {
  role: UserRole;
  studentCode: string;
  studentName: string;
  className: string;
}

const STORAGE_KEYS = {
  role: 'hbs_geo_trip_auth_role',
  code: 'hbs_geo_trip_auth_code',
  name: 'hbs_geo_trip_auth_name',
  className: 'hbs_geo_trip_auth_class',
} as const;

const TEACHER_PASSCODE = import.meta.env.VITE_TEACHER_PASSCODE || 'HBS2026!';

/**
 * Eindeutige Kürzel-Generierung nach Vorgabe:
 * Erste 2 Buchstaben Vorname + erste 2 Buchstaben Nachname (Umlaute & ß normalisiert).
 * Beispiel: "Lukas Müller" -> "LUMU", "Anna Schmidt" -> "ANSC".
 */
export function generateStudentCode(fullName: string): string {
  if (!fullName || !fullName.trim()) return '';
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : parts[0];

  const normalize = (val: string) =>
    val
      .replace(/ä/gi, 'ae')
      .replace(/ö/gi, 'oe')
      .replace(/ü/gi, 'ue')
      .replace(/ß/gi, 'ss')
      .replace(/[^a-zA-Z0-9]/g, '');

  const cleanLast = normalize(last);
  const cleanFirst = normalize(first);

  if (parts.length === 1) {
    return (cleanFirst.slice(0, 4) || 'SCHU').toUpperCase();
  }

  const code = (cleanFirst.slice(0, 2) + cleanLast.slice(0, 2)).toUpperCase();
  return code || 'SCHU';
}

export function getStudentKey(name: string, code?: string): string {
  const cleanCode = (code || '').toUpperCase().trim();
  if (cleanCode) return cleanCode;
  return (name || '').toLowerCase().trim();
}

export function loadAuthSession(): AuthSession {
  const roleRaw = localStorage.getItem(STORAGE_KEYS.role);
  const role: UserRole = roleRaw === 'student' || roleRaw === 'teacher' ? roleRaw : null;
  return {
    role,
    studentCode: (localStorage.getItem(STORAGE_KEYS.code) || '').trim().toUpperCase(),
    studentName: localStorage.getItem(STORAGE_KEYS.name) || '',
    className: localStorage.getItem(STORAGE_KEYS.className) || '6a',
  };
}

export function saveStudentSession(code: string, name: string, className: string): AuthSession {
  const normalizedCode = code.trim().toUpperCase();
  const cleanName = name.trim() || normalizedCode;
  const cleanClass = className.trim() || '6a';
  localStorage.setItem(STORAGE_KEYS.role, 'student');
  localStorage.setItem(STORAGE_KEYS.code, normalizedCode);
  localStorage.setItem(STORAGE_KEYS.name, cleanName);
  localStorage.setItem(STORAGE_KEYS.className, cleanClass);
  return {
    role: 'student',
    studentCode: normalizedCode,
    studentName: cleanName,
    className: cleanClass,
  };
}

export function verifyTeacherPasscode(passcode: string): boolean {
  return passcode.trim() === TEACHER_PASSCODE;
}

export function saveTeacherSession(): AuthSession {
  localStorage.setItem(STORAGE_KEYS.role, 'teacher');
  localStorage.setItem(STORAGE_KEYS.code, 'LEHRKRAFT');
  localStorage.setItem(STORAGE_KEYS.name, 'Lehrkraft');
  localStorage.setItem(STORAGE_KEYS.className, 'Klasse 6');
  return {
    role: 'teacher',
    studentCode: 'LEHRKRAFT',
    studentName: 'Lehrkraft',
    className: 'Klasse 6',
  };
}

export function clearAuthSession(): AuthSession {
  localStorage.removeItem(STORAGE_KEYS.role);
  localStorage.removeItem(STORAGE_KEYS.code);
  localStorage.removeItem(STORAGE_KEYS.name);
  localStorage.removeItem(STORAGE_KEYS.className);
  return {
    role: null,
    studentCode: '',
    studentName: '',
    className: '6a',
  };
}
