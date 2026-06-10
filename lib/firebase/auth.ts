import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, getFirebaseAuthAsync } from "./config";

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const auth = await getFirebaseAuthAsync();
  if (!auth) throw new Error("Firebase Auth is not available");

  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  const auth = await getFirebaseAuthAsync();
  if (!auth) throw new Error("Firebase Auth is not available");
  await signOut(auth);
}

export function getCurrentUserId(): string | null {
  const auth = getFirebaseAuth();
  return auth?.currentUser?.uid ?? null;
}

export function subscribeToAuth(
  callback: (user: User | null) => void
): () => void {
  let unsubscribe: (() => void) | undefined;
  let cancelled = false;

  getFirebaseAuthAsync()
    .then((auth) => {
      if (cancelled || !auth) {
        if (!auth) callback(null);
        return;
      }
      unsubscribe = onAuthStateChanged(auth, callback);
    })
    .catch(() => callback(null));

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}
