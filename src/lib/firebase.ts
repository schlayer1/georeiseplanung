import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

const app = isFirebaseConfigured
  ? getApps()[0] || initializeApp(firebaseConfig)
  : null;

export const firebaseAuth = app ? getAuth(app) : null;
export const firestoreDb = app ? getFirestore(app) : null;

let pendingAuthPromise: Promise<User | null> | null = null;

/**
 * Authentifiziert Schüler/Lehrkraft automatisch per Firebase Anonymous Auth,
 * damit Firestore Security Rules (request.auth != null) greifen.
 */
export async function ensureFirebaseAuth(): Promise<User | null> {
  if (!firebaseAuth) return null;
  if (firebaseAuth.currentUser) return firebaseAuth.currentUser;
  if (!pendingAuthPromise) {
    pendingAuthPromise = signInAnonymously(firebaseAuth)
      .then((cred) => cred.user)
      .catch(() => null)
      .finally(() => {
        pendingAuthPromise = null;
      });
  }
  return pendingAuthPromise;
}
