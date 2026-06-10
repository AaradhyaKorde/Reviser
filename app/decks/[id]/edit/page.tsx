"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DeckForm } from "@/components/deck/DeckForm";
import type { Deck } from "@/lib/types";
import { useRepository } from "@/lib/repository/context";
import { NotFound } from "@/components/ui/NotFound";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

export default function EditDeckPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const repo = useRepository();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setError(null);
    repo
      .getDeck(id)
      .then((d) => {
        if (!d) setNotFound(true);
        else setDeck(d);
      })
      .catch(() => setError("Failed to load deck. Please try again."))
      .finally(() => setLoading(false));
  }, [repo, id]);

  if (loading) {
    return <p className="animate-pulse text-text-muted">Loading...</p>;
  }

  if (notFound) {
    return <NotFound title="Deck not found" />;
  }

  if (error) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
        <Link href="/decks">
          <Button>Back to Decks</Button>
        </Link>
      </div>
    );
  }

  if (!deck) return null;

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
