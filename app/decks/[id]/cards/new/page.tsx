"use client";

import { useRouter } from "next/navigation";
import { CardForm } from "@/components/flashcard/CardForm";
import { useParams } from "next/navigation";

export default function NewCardPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold text-text">Add Flashcard 🃏</h1>
      <div className="rounded-2xl bg-surface/60 p-6 card-shadow">
        <CardForm
          deckId={id}
          onSuccess={() => router.push(`/decks/${id}`)}
          onCancel={() => router.back()}
        />
      </div>
    </div>
  );
}
