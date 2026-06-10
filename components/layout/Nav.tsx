"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Layers, BarChart3, BookOpen, LogOut } from "lucide-react";
import { LeafSprite } from "@/components/mascots";
import { useAuth } from "@/lib/firebase/auth-context";
import { Button } from "@/components/ui/Button";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/decks", label: "Decks", icon: Layers },
  { href: "/revise", label: "Revise", icon: BookOpen },
  { href: "/stats", label: "Stats", icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { email, signOut } = useAuth();
  const hideNav = pathname.includes("/revise") && pathname !== "/revise";

  if (hideNav) return null;

  return (
    <aside className="hidden md:flex md:min-h-screen md:w-64 md:flex-col md:border-r-2 md:border-primary/10 md:bg-surface/50 md:p-6">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <LeafSprite className="h-10 w-10" />
        <div>
          <h1 className="text-xl font-bold text-text">Reviser</h1>
          <p className="text-xs text-text-muted">NEET PG & INI-CET</p>
        </div>
      </Link>
      <nav className="flex flex-1 flex-col gap-2">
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
      <div className="mt-auto pt-6 border-t border-primary/10">
        {email && (
          <p className="mb-2 truncate text-xs text-text-muted" title={email}>
            {email}
          </p>
        )}
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={signOut}>
          <LogOut className="h-4 w-4" /> Sign Out
        </Button>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { signOut } = useAuth();
  const hideNav = pathname.includes("/revise") && pathname !== "/revise";

  if (hideNav) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-primary/10 bg-background/95 backdrop-blur md:hidden">
      <div className="flex justify-around py-2 items-center">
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
        <button
          onClick={signOut}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-semibold text-text-muted"
          aria-label="Sign out"
        >
          <LogOut className="h-5 w-5" />
          Out
        </button>
      </div>
    </nav>
  );
}

export function InstallPrompt() {
  return null; // Use InstallPromptBanner instead
}
