"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { subscribeToAuth, signOutUser } from "./auth";
import { LoginForm } from "@/components/auth/LoginForm";
import { LeafSprite } from "@/components/mascots";

interface AuthContextValue {
  uid: string | null;
  email: string | null;
  ready: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  uid: null,
  email: null,
  ready: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setUid(user?.uid ?? null);
      setEmail(user?.email ?? null);
      setReady(true);
    });
    return unsubscribe;
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
        <LeafSprite className="h-20 w-20 animate-pulse" />
        <p className="text-text-muted font-semibold">Loading Reviser...</p>
      </div>
    );
  }

  if (!uid) {
    return <LoginForm />;
  }

  return (
    <AuthContext.Provider value={{ uid, email, ready, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
