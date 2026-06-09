"use client";

import type { Difficulty } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { getIntervalDays } from "@/lib/spaced-repetition";

interface DifficultyRatingProps {
  onRate: (difficulty: Difficulty) => void;
  disabled?: boolean;
}

export function DifficultyRating({ onRate, disabled }: DifficultyRatingProps) {
  const options: { difficulty: Difficulty; emoji: string; label: string }[] = [
    { difficulty: "hard", emoji: "😰", label: "Hard" },
    { difficulty: "medium", emoji: "🤔", label: "Medium" },
    { difficulty: "easy", emoji: "😊", label: "Easy" },
  ];

  return (
    <div className="space-y-3">
      <p className="text-center text-sm font-semibold text-text-muted">
        How well did you know this?
      </p>
      <div className="grid grid-cols-3 gap-3">
        {options.map(({ difficulty, emoji, label }) => (
          <Button
            key={difficulty}
            variant={difficulty}
            size="lg"
            disabled={disabled}
            onClick={() => onRate(difficulty)}
            className="flex-col py-4"
          >
            <span className="text-2xl">{emoji}</span>
            <span>{label}</span>
            <span className="text-xs opacity-70">every {getIntervalDays(difficulty)}d</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
