"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { FirebaseRepository } from "@/lib/repository/firebase-repository";
import type { IRepository } from "@/lib/repository/types";

const RepositoryContext = createContext<IRepository | null>(null);

export function RepositoryProvider({ children }: { children: ReactNode }) {
  const { uid, ready } = useAuth();

  const repository = useMemo(() => {
    if (!uid) return null;
    return new FirebaseRepository(uid);
  }, [uid]);

  if (!ready || !repository) {
    return null;
  }

  return (
    <RepositoryContext.Provider value={repository}>
      {children}
    </RepositoryContext.Provider>
  );
}

export function useRepository(): IRepository {
  const repo = useContext(RepositoryContext);
  if (!repo) throw new Error("Repository not ready");
  return repo;
}

export function useRepositoryOptional(): IRepository | null {
  return useContext(RepositoryContext);
}
