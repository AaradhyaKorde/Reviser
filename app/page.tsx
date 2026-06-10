"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, BookOpen, Layers } from "lucide-react";
import { useRepository } from "@/lib/repository/context";
import type { DashboardStats, DeckWithStats } from "@/lib/types";
import { DeckCard } from "@/components/deck/DeckCard";
import { Button } from "@/components/ui/Button";
import { GreenOwl, LeafSprite, SleepyBlob } from "@/components/mascots";
import { MigrationBanner } from "@/components/migration/MigrationBanner";

export default function DashboardPage() {
  const repo = useRepository();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentDecks, setRecentDecks] = useState<DeckWithStats[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([repo.getDashboardStats(), repo.getDecks({ sort: "lastStudied" })])
      .then(([s, decks]) => {
        setStats(s);
        setRecentDecks(decks.slice(0, 6));
      })
      .catch(() => setError("Failed to load dashboard. Please refresh the page."));
  }, [repo]);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <MigrationBanner />
      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-dark p-6 text-white md:p-8"
      >
        <div className="relative z-10">
          <h1 className="text-2xl font-extrabold md:text-3xl">
            Welcome back, future doctor! 🩺
          </h1>
          <p className="mt-2 max-w-lg opacity-90">
            Revise smart for NEET PG & INI-CET with spaced repetition flashcards.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/revise">
              <Button variant="secondary" size="lg">
                <BookOpen className="h-5 w-5" /> Revise All Due
              </Button>
            </Link>
            <Link href="/decks/new">
              <Button variant="ghost" size="lg" className="text-white hover:bg-white/20">
                <Plus className="h-5 w-5" /> New Deck
              </Button>
            </Link>
          </div>
        </div>
        <GreenOwl className="absolute -right-2 -bottom-2 h-32 w-32 opacity-30 md:h-40 md:w-40" />
      </motion.section>

      {stats && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard icon="📚" label="Total Cards" value={stats.totalCards} />
          <StatCard icon="📋" label="Decks" value={stats.totalDecks} />
          <StatCard
            icon="⏰"
            label="Due Today"
            value={stats.dueToday}
            highlight={stats.dueToday > 0}
          />
          <StatCard icon="🔥" label="Streak" value={`${stats.streak}d`} />
        </div>
      )}

      {stats && stats.dueBySubject.length > 0 && (
        <section className="rounded-2xl bg-surface/60 p-5">
          <h2 className="mb-4 text-lg font-bold text-text">Due Today by Subject</h2>
          <div className="space-y-3">
            {stats.dueBySubject.slice(0, 8).map(({ subject, count }) => {
              const max = stats.dueBySubject[0]?.count ?? 1;
              return (
                <div key={subject}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium text-text">{subject}</span>
                    <span className="text-text-muted">{count}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-background">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(count / max) * 100}%` }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-text flex items-center gap-2">
            <Layers className="h-5 w-5" /> Your Decks
          </h2>
          <Link href="/decks" className="text-sm font-semibold text-primary hover:underline">
            View all →
          </Link>
        </div>
        {recentDecks.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentDecks.map((deck) => (
              <DeckCard key={deck.id} deck={deck} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  highlight,
}: {
  icon: string;
  label: string;
  value: number | string;
  highlight?: boolean;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      className={`rounded-2xl p-4 card-shadow ${highlight ? "bg-primary/10 border-2 border-primary" : "bg-surface"}`}
    >
      <span className="text-2xl">{icon}</span>
      <p className="mt-1 text-2xl font-extrabold text-text">{value}</p>
      <p className="text-sm text-text-muted">{label}</p>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-surface/60 py-12 text-center">
      <div className="flex gap-4">
        <LeafSprite className="h-16 w-16" />
        <SleepyBlob className="h-16 w-16" />
      </div>
      <h3 className="mt-4 text-lg font-bold text-text">No decks yet</h3>
      <p className="mt-1 text-text-muted">Create your first deck to start revising!</p>
      <Link href="/decks/new" className="mt-4">
        <Button>
          <Plus className="h-4 w-4" /> Create Deck
        </Button>
      </Link>
    </div>
  );
}
