"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { CardForm } from "@/components/flashcard/CardForm";
import type { Flashcard } from "@/lib/types";
import { useRepository } from "@/lib/repository/context";
import { NotFound } from "@/components/ui/NotFound";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";

export default function EditCardPage() {
  const { id, cardId } = useParams<{ id: string; cardId: string }>();
  const router = useRouter();
  const repo = useRepository();
  const [card, setCard] = useState<Flashcard | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setError(null);
    repo
      .getFlashcard(cardId)
      .then((c) => {
        if (!c || c.deckId !== id) setNotFound(true);
        else setCard(c);
      })
      .catch(() => setError("Failed to load flashcard. Please try again."))
      .finally(() => setLoading(false));
  }, [repo, cardId, id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await repo.deleteFlashcard(cardId);
      router.push(`/decks/${id}`);
    } catch {
      setError("Failed to delete flashcard. Please try again.");
      setDeleting(false);
      setShowDelete(false);
    }
  };

  if (loading) {
    return <p className="animate-pulse text-text-muted">Loading...</p>;
  }

  if (notFound) {
    return (
      <NotFound
        title="Flashcard not found"
        backHref={`/decks/${id}`}
        backLabel="Back to Deck"
      />
    );
  }

  if (error && !card) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
        <Link href={`/decks/${id}`}>
          <Button>Back to Deck</Button>
        </Link>
      </div>
    );
  }

  if (!card) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-text">Edit Flashcard ✏️</h1>
        <Button variant="danger" size="sm" onClick={() => setShowDelete(true)}>
          <Trash2 className="h-4 w-4" /> Delete
        </Button>
      </div>
      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      <div className="rounded-2xl bg-surface/60 p-6 card-shadow">
        <CardForm
          deckId={id}
          card={card}
          onSuccess={() => router.push(`/decks/${id}`)}
          onCancel={() => router.back()}
        />
      </div>

      <Modal open={showDelete} onClose={() => setShowDelete(false)} title="Delete Flashcard?">
        <p className="mb-4 text-text-muted">
          This will permanently delete this flashcard and its images.
        </p>
        <div className="flex gap-3">
          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </Button>
          <Button variant="ghost" onClick={() => setShowDelete(false)}>
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
