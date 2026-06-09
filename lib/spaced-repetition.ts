import type { Difficulty } from "@/lib/types";

const INTERVALS: Record<Difficulty, number> = {
  easy: 6 * 24 * 60 * 60 * 1000,
  medium: 4 * 24 * 60 * 60 * 1000,
  hard: 2 * 24 * 60 * 60 * 1000,
};

export function getNextReviewAt(difficulty: Difficulty, from: number = Date.now()): number {
  return from + INTERVALS[difficulty];
}

export function isDue(nextReviewAt: number | null, now: number = Date.now()): boolean {
  return nextReviewAt === null || nextReviewAt <= now;
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  const labels: Record<Difficulty, string> = {
    easy: "Easy 😊",
    medium: "Medium 🤔",
    hard: "Hard 😰",
  };
  return labels[difficulty];
}

export function getDifficultyEmoji(difficulty: Difficulty): string {
  const emojis: Record<Difficulty, string> = {
    easy: "😊",
    medium: "🤔",
    hard: "😰",
  };
  return emojis[difficulty];
}

export function getIntervalDays(difficulty: Difficulty): number {
  const days: Record<Difficulty, number> = {
    easy: 6,
    medium: 4,
    hard: 2,
  };
  return days[difficulty];
}
