"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CardForm } from "@/components/flashcard/CardForm";
import type { Flashcard } from "@/lib/types";
import { useRepository } from "@/lib/repository/context";

export default function EditCardPage() {
  const { id, cardId } = useParams<{ id: string; cardId: string }>();
  const router = useRouter();
  const repo = useRepository();
  const [card, setCard] = useState<Flashcard | null>(null);

  useEffect(() => {
    repo.getFlashcard(cardId).then((c) => setCard(c ?? null));
  }, [repo, cardId]);

  if (!card) {
    return <p className="animate-pulse text-text-muted">Loading...</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold text-text">Edit Flashcard ✏️</h1>
      <div className="rounded-2xl bg-surface/60 p-6 card-shadow">
        <CardForm
          deckId={id}
          card={card}
          onSuccess={() => router.push(`/decks/${id}`)}
          onCancel={() => router.back()}
        />
      </div>
    </div>
  );
}
