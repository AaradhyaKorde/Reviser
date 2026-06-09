"use client";

import { motion } from "framer-motion";
import { GreenOwl } from "@/components/mascots";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

interface SessionSummaryProps {
  durationMs: number;
  cardsReviewed: number;
  easy: number;
  medium: number;
  hard: number;
  deckId?: string;
  onClose?: () => void;
}

function formatDuration(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  if (min === 0) return `${rem}s`;
  return `${min}m ${rem}s`;
}

export function SessionSummary({
  durationMs,
  cardsReviewed,
  easy,
  medium,
  hard,
  deckId,
  onClose,
}: SessionSummaryProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mx-auto max-w-md rounded-3xl bg-surface p-8 text-center card-shadow-lg"
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="mx-auto mb-4"
      >
        <GreenOwl className="mx-auto h-24 w-24" />
      </motion.div>
      <h2 className="text-2xl font-bold text-text">Session Complete! 🎉</h2>
      <p className="mt-2 text-text-muted">Great work keeping up with revision!</p>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <StatBox label="Time" value={formatDuration(durationMs)} emoji="⏱️" />
        <StatBox label="Cards" value={String(cardsReviewed)} emoji="📚" />
        <StatBox label="Easy" value={String(easy)} emoji="😊" />
        <StatBox label="Medium" value={String(medium)} emoji="🤔" />
        <StatBox label="Hard" value={String(hard)} emoji="😰" />
      </div>
      <div className="mt-6 flex flex-col gap-2">
        {deckId && (
          <Link href={`/decks/${deckId}`}>
            <Button className="w-full">Back to Deck</Button>
          </Link>
        )}
        <Link href="/">
          <Button variant="secondary" className="w-full">
            Dashboard
          </Button>
        </Link>
        {onClose && (
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        )}
      </div>
    </motion.div>
  );
}

function StatBox({ label, value, emoji }: { label: string; value: string; emoji: string }) {
  return (
    <div className="rounded-2xl bg-background p-3">
      <span className="text-xl">{emoji}</span>
      <p className="text-lg font-bold text-text">{value}</p>
      <p className="text-xs text-text-muted">{label}</p>
    </div>
  );
}
