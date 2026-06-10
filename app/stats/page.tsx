"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, TrendingUp, BookOpen } from "lucide-react";
import { useRepository } from "@/lib/repository/context";
import type { StudySession, DeckWithStats } from "@/lib/types";
import { GreenOwl } from "@/components/mascots";

export default function StatsPage() {
  const repo = useRepository();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [decks, setDecks] = useState<DeckWithStats[]>([]);
  const [stats, setStats] = useState<{ dueToday: number; streak: number; totalCards: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([repo.getSessions(), repo.getDecks(), repo.getDashboardStats()])
      .then(([s, d, dash]) => {
        setSessions(s);
        setDecks(d);
        setStats({ dueToday: dash.dueToday, streak: dash.streak, totalCards: dash.totalCards });
      })
      .catch(() => setError("Failed to load stats. Please try again."));
  }, [repo]);

  const deckMap = new Map(decks.map((d) => [d.id, d]));

  const avgTime =
    sessions.length > 0
      ? sessions.reduce((a, s) => a + s.durationMs, 0) / sessions.length
      : 0;

  const mastered = decks.reduce(
    (acc, d) => acc + (d.cardCount - d.dueCount),
    0
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center gap-4">
        <GreenOwl className="h-16 w-16" />
        <div>
          <h1 className="text-2xl font-extrabold text-text">Your Progress 📊</h1>
          <p className="text-text-muted">Track your revision journey</p>
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <MiniStat icon="🔥" label="Streak" value={`${stats.streak} days`} />
          <MiniStat icon="⏰" label="Due Today" value={String(stats.dueToday)} />
          <MiniStat icon="✅" label="Mastered" value={String(mastered)} />
          <MiniStat icon="📚" label="Total Cards" value={String(stats.totalCards)} />
        </div>
      )}

      <section className="rounded-2xl bg-surface/60 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-text">
          <TrendingUp className="h-5 w-5" /> Overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-background p-4 text-center">
            <p className="text-2xl font-bold text-text">{sessions.length}</p>
            <p className="text-sm text-text-muted">Total Sessions</p>
          </div>
          <div className="rounded-xl bg-background p-4 text-center">
            <p className="text-2xl font-bold text-text">{formatDuration(avgTime)}</p>
            <p className="text-sm text-text-muted">Avg Session Time</p>
          </div>
          <div className="rounded-xl bg-background p-4 text-center">
            <p className="text-2xl font-bold text-text">
              {sessions.reduce((a, s) => a + s.cardsReviewed, 0)}
            </p>
            <p className="text-sm text-text-muted">Cards Reviewed</p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-text">
          <Clock className="h-5 w-5" /> Session History
        </h2>
        {sessions.length === 0 ? (
          <div className="rounded-2xl bg-surface/60 py-12 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-primary" />
            <p className="mt-4 text-text-muted">No study sessions yet. Start revising!</p>
            <Link href="/revise" className="mt-4 inline-block text-primary font-semibold hover:underline">
              Revise now →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.slice(0, 20).map((session, i) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between rounded-xl border-2 border-primary/10 bg-white p-4"
              >
                <div>
                  <p className="font-semibold text-text">
                    {deckMap.get(session.deckId)?.title ?? "Unknown Deck"}
                  </p>
                  <p className="text-sm text-text-muted">
                    {new Date(session.completedAt).toLocaleDateString()} ·{" "}
                    {session.cardsReviewed} cards
                  </p>
                </div>
                <span className="rounded-full bg-surface px-3 py-1 font-mono text-sm font-bold text-text">
                  ⏱️ {formatDuration(session.durationMs)}
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MiniStat({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4 card-shadow">
      <span className="text-xl">{icon}</span>
      <p className="mt-1 text-lg font-bold text-text">{value}</p>
      <p className="text-xs text-text-muted">{label}</p>
    </div>
  );
}

function formatDuration(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  if (min === 0) return `${rem}s`;
  return `${min}m ${rem}s`;
}
