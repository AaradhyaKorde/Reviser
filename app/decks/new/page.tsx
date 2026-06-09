"use client";

import { useRouter } from "next/navigation";
import { DeckForm } from "@/components/deck/DeckForm";
import { LeafSprite } from "@/components/mascots";

export default function NewDeckPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <LeafSprite className="h-12 w-12" />
        <div>
          <h1 className="text-2xl font-extrabold text-text">Create New Deck</h1>
          <p className="text-text-muted">Build a deck for your NEET PG topics</p>
        </div>
      </div>
      <div className="rounded-2xl bg-surface/60 p-6 card-shadow">
        <DeckForm
          onSuccess={(deck) => router.push(`/decks/${deck.id}`)}
          onCancel={() => router.back()}
        />
      </div>
    </div>
  );
}
