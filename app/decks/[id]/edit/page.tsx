"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DeckForm } from "@/components/deck/DeckForm";
import type { Deck } from "@/lib/types";
import { useRepository } from "@/lib/repository/context";

export default function EditDeckPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const repo = useRepository();
  const [deck, setDeck] = useState<Deck | null>(null);

  useEffect(() => {
    repo.getDeck(id).then((d) => setDeck(d ?? null));
  }, [repo, id]);

  if (!deck) {
    return <p className="animate-pulse text-text-muted">Loading...</p>;
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-extrabold text-text">Edit Deck ✏️</h1>
      <div className="rounded-2xl bg-surface/60 p-6 card-shadow">
        <DeckForm
          deck={deck}
          onSuccess={() => router.push(`/decks/${id}`)}
          onCancel={() => router.back()}
        />
      </div>
    </div>
  );
}
