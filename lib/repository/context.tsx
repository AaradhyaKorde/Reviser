"use client";

import { createContext, useContext, type ReactNode } from "react";
import { repository } from "@/lib/repository/local-repository";
import type { IRepository } from "@/lib/repository/types";

const RepositoryContext = createContext<IRepository>(repository);

export function RepositoryProvider({ children }: { children: ReactNode }) {
  return (
    <RepositoryContext.Provider value={repository}>{children}</RepositoryContext.Provider>
  );
}

export function useRepository(): IRepository {
  return useContext(RepositoryContext);
}
