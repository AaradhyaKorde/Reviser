"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthReady } from "./auth";
import { LeafSprite } from "@/components/mascots";

interface AuthContextValue {
  uid: string | null;
  ready: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  uid: null,
  ready: false,
  error: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onAuthReady()
      .then((user) => {
        setUid(user.uid);
        setReady(true);
      })
      .catch((err) => {
        console.error("Firebase auth failed:", err);
        setError(err instanceof Error ? err.message : "Authentication failed");
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
        <LeafSprite className="h-20 w-20 animate-pulse" />
        <p className="text-text-muted font-semibold">Loading Reviser...</p>
      </div>
    );
  }

  if (error || !uid) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4 p-6 text-center">
        <p className="text-lg font-bold text-text">Could not connect to Firebase</p>
        <p className="text-text-muted max-w-md">{error ?? "Unknown error"}</p>
        <p className="text-sm text-text-muted">
          Enable Anonymous Auth, Firestore, and Storage in the Firebase Console.
        </p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ uid, ready, error }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
