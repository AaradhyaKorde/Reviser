import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  type Auth,
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  type Firestore,
} from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;
let firestore: Firestore | undefined;
let authPersistenceReady: Promise<Auth | null> | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === "undefined") return null;
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) return null;
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return app;
}

export function getFirebaseAuth(): Auth | null {
  const firebaseApp = getFirebaseApp();
  return firebaseApp ? getAuth(firebaseApp) : null;
}

export async function getFirebaseAuthAsync(): Promise<Auth | null> {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;

  if (!authPersistenceReady) {
    authPersistenceReady = (async () => {
      const auth = getAuth(firebaseApp);
      await setPersistence(auth, browserLocalPersistence);
      return auth;
    })();
  }

  return authPersistenceReady;
}

export function getFirebaseDb() {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;

  if (!firestore) {
    try {
      firestore = initializeFirestore(firebaseApp, {
        localCache: persistentLocalCache(),
      });
    } catch {
      firestore = getFirestore(firebaseApp);
    }
  }

  return firestore;
}

export function getFirebaseStorage() {
  const firebaseApp = getFirebaseApp();
  return firebaseApp ? getStorage(firebaseApp) : null;
}
