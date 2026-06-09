"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import type { Difficulty, Flashcard, SessionRating } from "@/lib/types";
import { useRepository } from "@/lib/repository/context";
import { FlashcardFlip } from "@/components/flashcard/FlashcardFlip";
import { DifficultyRating } from "@/components/flashcard/DifficultyRating";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Stopwatch, useStopwatch } from "@/components/revise/Stopwatch";
import { SessionSummary } from "@/components/revise/SessionSummary";
import { Button } from "@/components/ui/Button";
import { X } from "lucide-react";

interface ReviseSessionProps {
  deckId?: string;
  mode?: "due" | "all";
  global?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function ReviseSession({ deckId, mode = "due", global = false }: ReviseSessionProps) {
  const repo = useRepository();
  const router = useRouter();
  const stopwatch = useStopwatch();

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<SessionRating[]>([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [startedAt] = useState(Date.now());

  useEffect(() => {
    const load = async () => {
      let loaded: Flashcard[];
      if (global) {
        loaded = await repo.getDueFlashcards();
      } else if (deckId) {
        loaded =
          mode === "due"
            ? await repo.getDueFlashcards(deckId)
            : await repo.getFlashcards(deckId, "all");
      } else {
        loaded = [];
      }
      setCards(shuffle(loaded));
      setLoading(false);
      if (loaded.length > 0) stopwatch.start();
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId, mode, global, repo]);

  const current = cards[index];

  const counts = useMemo(() => {
    const c = { easy: 0, medium: 0, hard: 0 };
    ratings.forEach((r) => c[r.difficulty]++);
    return c;
  }, [ratings]);

  const finishSession = useCallback(async () => {
    const durationMs = stopwatch.getElapsed();
    stopwatch.pause();
    if (deckId && ratings.length > 0) {
      await repo.createSession({
        deckId,
        startedAt,
        completedAt: Date.now(),
        durationMs,
        cardsReviewed: ratings.length,
        ratings,
      });
    } else if (global && ratings.length > 0) {
      const byDeck = new Map<string, SessionRating[]>();
      for (const r of ratings) {
        const card = cards.find((c) => c.id === r.cardId);
        if (card) {
          const list = byDeck.get(card.deckId) ?? [];
          list.push(r);
          byDeck.set(card.deckId, list);
        }
      }
      for (const [dId, deckRatings] of byDeck) {
        await repo.createSession({
          deckId: dId,
          startedAt,
          completedAt: Date.now(),
          durationMs: Math.round(durationMs / byDeck.size),
          cardsReviewed: deckRatings.length,
          ratings: deckRatings,
        });
      }
    }
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    setDone(true);
  }, [deckId, global, ratings, cards, repo, startedAt, stopwatch]);

  const handleRate = async (difficulty: Difficulty) => {
    if (!current) return;
    await repo.rateFlashcard(current.id, difficulty);
    const newRatings = [...ratings, { cardId: current.id, difficulty }];
    setRatings(newRatings);
    setFlipped(false);

    if (index + 1 >= cards.length) {
      await finishSession();
    } else {
      setIndex(index + 1);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-text-muted animate-pulse">Loading cards... 📚</p>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <span className="text-6xl">🎉</span>
        <h2 className="text-xl font-bold text-text">All caught up!</h2>
        <p className="text-text-muted">No cards due for revision right now.</p>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  if (done) {
    return (
      <SessionSummary
        durationMs={stopwatch.getElapsed()}
        cardsReviewed={ratings.length}
        easy={counts.easy}
        medium={counts.medium}
        hard={counts.hard}
        deckId={deckId}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="flex items-center justify-between border-b-2 border-primary/10 px-4 py-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <X className="h-5 w-5" /> Exit
        </Button>
        <Stopwatch running={stopwatch.running} elapsedMs={stopwatch.getElapsed()} onToggle={stopwatch.toggle} />
        <span className="text-sm font-bold text-text">
          {index + 1} / {cards.length}
        </span>
      </header>

      <div className="px-4 pt-2">
        <ProgressBar current={index} total={cards.length} />
      </div>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4 overflow-y-auto">
        {current && (
          <FlashcardFlip
            front={current.front}
            back={current.back}
            flipped={flipped}
            onFlip={() => setFlipped(!flipped)}
            color={current.color}
          />
        )}
        {flipped && <DifficultyRating onRate={handleRate} />}
        {!flipped && (
          <p className="text-sm text-text-muted">Tap the card to flip it over</p>
        )}
      </main>
    </div>
  );
}
