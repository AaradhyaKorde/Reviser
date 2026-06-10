"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/firebase/auth-context";
import { RepositoryProvider } from "@/lib/repository/context";
import { Sidebar, BottomNav } from "@/components/layout/Nav";
import { InstallPromptBanner } from "@/components/layout/InstallPrompt";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <RepositoryProvider>
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex flex-1 flex-col pb-20 md:pb-0">
            <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
          </div>
        </div>
        <BottomNav />
        <InstallPromptBanner />
      </RepositoryProvider>
    </AuthProvider>
  );
}
