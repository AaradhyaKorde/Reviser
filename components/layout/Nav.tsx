"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Layers, BarChart3, BookOpen } from "lucide-react";
import { LeafSprite } from "@/components/mascots";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/decks", label: "Decks", icon: Layers },
  { href: "/revise", label: "Revise", icon: BookOpen },
  { href: "/stats", label: "Stats", icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const hideNav = pathname.includes("/revise") && pathname !== "/revise";

  if (hideNav) return null;

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:border-r-2 md:border-primary/10 md:bg-surface/50 md:p-6">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <LeafSprite className="h-10 w-10" />
        <div>
          <h1 className="text-xl font-bold text-text">Reviser</h1>
          <p className="text-xs text-text-muted">NEET PG & INI-CET</p>
        </div>
      </Link>
      <nav className="flex flex-col gap-2">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold transition-colors ${
                active
                  ? "bg-primary text-white card-shadow"
                  : "text-text-muted hover:bg-surface-hover"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const hideNav = pathname.includes("/revise") && pathname !== "/revise";

  if (hideNav) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-primary/10 bg-background/95 backdrop-blur md:hidden">
      <div className="flex justify-around py-2">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-semibold ${
                active ? "text-primary" : "text-text-muted"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function InstallPrompt() {
  return null; // Use InstallPromptBanner instead
}
