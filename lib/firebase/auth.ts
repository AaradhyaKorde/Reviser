import {
  onAuthStateChanged,
  signInAnonymously,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "./config";

export async function ensureAnonymousAuth(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error("Firebase Auth is not available");

  if (auth.currentUser) return auth.currentUser;

  const result = await signInAnonymously(auth);
  return result.user;
}

export function getCurrentUserId(): string | null {
  const auth = getFirebaseAuth();
  return auth?.currentUser?.uid ?? null;
}

export function onAuthReady(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) return Promise.reject(new Error("Firebase Auth is not available"));

  return new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        unsubscribe();
        try {
          if (user) {
            resolve(user);
          } else {
            const signedIn = await signInAnonymously(auth);
            resolve(signedIn.user);
          }
        } catch (err) {
          reject(err);
        }
      },
      reject
    );
  });
}
