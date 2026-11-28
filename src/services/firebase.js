/**
 * Firebase Client Integration Bridge for Aarkonam Studios
 * 
 * Configured dynamically via VITE_FIREBASE_* environment variables.
 * When properly configured, connects to Firebase Auth, Cloud Firestore,
 * and Cloud Storage for authenticated production administration.
 * If credentials are not supplied or unconfigured, falls back to the
 * offline sandbox enclave to allow local development without crashing.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, initializeFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || ''
};

// Check if valid credentials have been supplied
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey.length > 10 &&
  !firebaseConfig.apiKey.includes('YOUR_FIREBASE') &&
  firebaseConfig.projectId &&
  !firebaseConfig.projectId.includes('placeholder')
);

let app = null;
let auth = null;
let db = null;
let storage = null;

if (isFirebaseConfigured) {
  try {
    if (getApps().length > 0) {
      app = getApp();
      db = getFirestore(app);
    } else {
      app = initializeApp(firebaseConfig);
      // Enable auto-detect long polling so that restrictive networks, localhost proxies,
      // and browser privacy shields do not block the connection with "client is offline".
      db = initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true
      });
    }
    auth = getAuth(app);
    storage = getStorage(app);

    // Development-only: optionally bind to the LOCAL Firebase Emulators so the
    // app can run fully against emulator (firestore:8080, auth:9099).
    // Gated behind VITE_USE_EMULATOR=true AND import.meta.env.DEV so production
    // builds NEVER connect to the emulators.
    if (import.meta.env.DEV && env.VITE_USE_EMULATOR === 'true') {
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
      connectAuthEmulator(auth, 'http://127.0.0.1:9099');
      console.info('[Aarkonam Firebase] Connected to LOCAL Firebase Emulators (firestore:8080, auth:9099).');
    }
  } catch (err) {
    console.warn('[Aarkonam Firebase] Failed to initialize Firebase client:', err);
    app = null;
    auth = null;
    db = null;
    storage = null;
  }
}

export { app, auth, db, storage };

export const firebaseDiagnostics = {
  configured: Boolean(auth && db),
  projectId: isFirebaseConfigured ? firebaseConfig.projectId : 'LOCAL_SANDBOX_ACTIVE',
  authDomain: isFirebaseConfigured ? firebaseConfig.authDomain : 'offline.local',
  storageBucket: isFirebaseConfigured ? firebaseConfig.storageBucket : 'local-media-library'
};
