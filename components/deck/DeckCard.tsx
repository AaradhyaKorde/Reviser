"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Layers } from "lucide-react";
import type { DeckWithStats } from "@/lib/types";
import { Chip } from "@/components/ui/Chip";

interface DeckCardProps {
  deck: DeckWithStats;
}

export function DeckCard({ deck }: DeckCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <Link
        href={`/decks/${deck.id}`}
        className="block rounded-2xl border-2 border-primary/10 p-5 card-shadow transition-colors hover:border-primary/30"
        style={{ backgroundColor: deck.color }}
      >
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-bold text-text line-clamp-2">{deck.title}</h3>
          {deck.dueCount > 0 && (
            <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white">
              {deck.dueCount} due
            </span>
          )}
        </div>
        {deck.subject && (
          <p className="mt-1 text-sm font-medium text-text-muted">{deck.subject}</p>
        )}
        {deck.description && (
          <p className="mt-2 text-sm text-text-muted line-clamp-2">{deck.description}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-1">
          {deck.tags.slice(0, 3).map((t) => (
            <Chip key={t} label={t} size="sm" />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-4 text-sm text-text-muted">
          <span className="flex items-center gap-1">
            <Layers className="h-4 w-4" /> {deck.cardCount} cards
          </span>
          {deck.lastStudiedAt && (
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" /> Studied recently
            </span>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
