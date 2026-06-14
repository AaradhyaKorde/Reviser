"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import type { Difficulty, Flashcard, SessionRating } from "@/lib/types";
import { useRepository } from "@/lib/repository/context";
import { prefetchImages } from "@/lib/image-cache";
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rateError, setRateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [startedAt] = useState(Date.now());

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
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
        const shuffled = shuffle(loaded);
        setCards(shuffled);
        if (shuffled.length > 0) {
          stopwatch.start();
          prefetchImages(repo, shuffled, { startIndex: 0 });
        }
      } catch {
        setLoadError("Failed to load cards. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId, mode, global, repo]);

  const current = cards[index];

  useEffect(() => {
    if (cards.length > 0) {
      prefetchImages(repo, cards, { startIndex: index });
    }
  }, [index, cards, repo]);

  const counts = useMemo(() => {
    const c = { easy: 0, medium: 0, hard: 0 };
    ratings.forEach((r) => c[r.difficulty]++);
    return c;
  }, [ratings]);

  const finishSession = useCallback(
    async (sessionRatings: SessionRating[]) => {
      const durationMs = stopwatch.getElapsed();
      stopwatch.pause();

      try {
        if (deckId && sessionRatings.length > 0) {
          await repo.createSession({
            deckId,
            startedAt,
            completedAt: Date.now(),
            durationMs,
            cardsReviewed: sessionRatings.length,
            ratings: sessionRatings,
          });
        } else if (global && sessionRatings.length > 0) {
          const byDeck = new Map<string, SessionRating[]>();
          for (const r of sessionRatings) {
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
      } catch {
        setRateError("Failed to save session. Your ratings were saved.");
      }

      setDone(true);
    },
    [deckId, global, cards, repo, startedAt, stopwatch]
  );

  const handleRate = async (difficulty: Difficulty) => {
    if (!current || saving) return;

    const newRatings: SessionRating[] = [
      ...ratings,
      { cardId: current.id, difficulty },
    ];
    const isLast = index + 1 >= cards.length;

    setRateError(null);
    setSaving(true);
    setRatings(newRatings);
    setFlipped(false);

    if (isLast) {
      setDone(true);
    } else {
      setIndex(index + 1);
    }

    try {
      await repo.rateFlashcard(current.id, difficulty, current);
      if (isLast) {
        finishSession(newRatings);
      }
    } catch {
      setRateError("Failed to save rating. Please try again.");
      if (isLast) setDone(false);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-text-muted animate-pulse">Loading cards... 📚</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{loadError}</p>
        <Button onClick={() => router.back()}>Go Back</Button>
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

      <main className="flex flex-1 min-h-0 flex-col items-center justify-center gap-6 overflow-y-auto p-4">
        {current && (
          <div className="w-full max-w-lg shrink-0">
            <FlashcardFlip
              deckId={current.deckId}
              front={current.front}
              back={current.back}
              flipped={flipped}
              onFlip={() => setFlipped(!flipped)}
              color={current.color}
            />
          </div>
        )}
        {rateError && (
          <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{rateError}</p>
        )}
        {flipped && <DifficultyRating onRate={handleRate} disabled={saving} />}
        {!flipped && (
          <p className="text-sm text-text-muted">Tap the card to flip it over</p>
        )}
      </main>
    </div>
  );
}
