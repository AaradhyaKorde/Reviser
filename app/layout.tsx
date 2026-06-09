import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { RepositoryProvider } from "@/lib/repository/context";
import { Sidebar, BottomNav } from "@/components/layout/Nav";
import { InstallPromptBanner } from "@/components/layout/InstallPrompt";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Reviser — NEET PG Flashcards",
  description:
    "A calming flashcard app for NEET PG and INI-CET preparation. Create decks, revise with spaced repetition, and track your progress.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Reviser",
  },
};

export const viewport: Viewport = {
  themeColor: "#16a34a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icons/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
      </head>
      <body className={`${nunito.variable} font-sans`}>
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
      </body>
    </html>
  );
}
