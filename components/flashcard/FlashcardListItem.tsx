"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { isDue } from "@/lib/spaced-repetition";
import type { Flashcard } from "@/lib/types";
import { Chip } from "@/components/ui/Chip";
import { getDifficultyEmoji } from "@/lib/spaced-repetition";

interface FlashcardListItemProps {
  card: Flashcard;
  deckId: string;
}

export function FlashcardListItem({ card, deckId }: FlashcardListItemProps) {
  const due = isDue(card.nextReviewAt);

  return (
    <motion.div whileHover={{ x: 4 }} className="rounded-xl border-2 border-primary/10 bg-white p-4">
      <Link href={`/decks/${deckId}/cards/${card.id}/edit`} className="block">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-text line-clamp-2">{card.front.text || "Empty card"}</p>
          <div className="flex shrink-0 items-center gap-1">
            {due && (
              <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-bold text-primary">
                Due
              </span>
            )}
            {card.difficulty && (
              <span className="text-lg" title={card.difficulty}>
                {getDifficultyEmoji(card.difficulty)}
              </span>
            )}
          </div>
        </div>
        <p className="mt-1 text-sm text-text-muted line-clamp-1">{card.back.text}</p>
        {card.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {card.tags.map((t) => (
              <Chip key={t} label={t} color={card.color} />
            ))}
          </div>
        )}
      </Link>
    </motion.div>
  );
}
