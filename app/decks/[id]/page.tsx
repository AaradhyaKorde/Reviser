"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Play,
  Trash2,
  Download,
  Upload,
  BookOpen,
} from "lucide-react";
import { useRepository } from "@/lib/repository/context";
import type { CardFilterOption, Deck, Flashcard } from "@/lib/types";
import { FlashcardListItem } from "@/components/flashcard/FlashcardListItem";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Modal } from "@/components/ui/Modal";
import { NotFound } from "@/components/ui/NotFound";

export default function DeckDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const repo = useRepository();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [filter, setFilter] = useState<CardFilterOption>("all");
  const [showDelete, setShowDelete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [d, c] = await Promise.all([
        repo.getDeck(id),
        repo.getFlashcards(id, filter),
      ]);
      if (!d) {
        setNotFound(true);
        setDeck(null);
      } else {
        setDeck(d);
        setCards(c);
      }
    } catch {
      setError("Failed to load deck. Please try again.");
    }
  }, [repo, id, filter]);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setError(null);
    load().finally(() => setLoading(false));
  }, [load]);

  const handleDelete = async () => {
    try {
      await repo.deleteDeck(id);
      router.push("/decks");
    } catch {
      setError("Failed to delete deck. Please try again.");
      setShowDelete(false);
    }
  };

  const handleExport = async () => {
    try {
      const json = await repo.exportDeck(id);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${deck?.title ?? "deck"}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to export deck. Please try again.");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      await repo.importDeck(text);
      await load();
    } catch {
      setImportError("Failed to import deck. Check the file format and try again.");
    }
    e.target.value = "";
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="animate-pulse text-text-muted">Loading deck...</p>
      </div>
    );
  }

  if (notFound) {
    return <NotFound title="Deck not found" />;
  }

  if (error && !deck) {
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
    <div className="mx-auto max-w-4xl space-y-6">
      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      {importError && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{importError}</p>
      )}
      <div
        className="rounded-3xl border-2 border-primary/10 p-6 card-shadow"
        style={{ backgroundColor: deck.color }}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-text">{deck.title}</h1>
            {deck.subject && (
              <p className="mt-1 font-medium text-text-muted">{deck.subject}</p>
            )}
            {deck.description && (
              <p className="mt-2 text-text-muted">{deck.description}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-1">
              {deck.tags.map((t) => (
                <Chip key={t} label={t} />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/decks/${id}/revise`}>
              <Button>
                <Play className="h-4 w-4" /> Revise Due
              </Button>
            </Link>
            <Link href={`/decks/${id}/revise?mode=all`}>
              <Button variant="secondary">
                <BookOpen className="h-4 w-4" /> Revise All
              </Button>
            </Link>
            <Link href={`/decks/${id}/edit`}>
              <Button variant="secondary">
                <Pencil className="h-4 w-4" /> Edit
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["all", "due", "easy", "medium", "hard"] as CardFilterOption[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-sm font-semibold capitalize ${
                filter === f ? "bg-primary text-white" : "bg-surface text-text-muted"
              }`}
            >
              {f === "all" ? "All" : f}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/decks/${id}/cards/new`}>
            <Button size="sm">
              <Plus className="h-4 w-4" /> Add Card
            </Button>
          </Link>
          <Button size="sm" variant="secondary" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import
          </Button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <Button size="sm" variant="danger" onClick={() => setShowDelete(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-surface/60 py-12 text-center">
          <BookOpen className="h-12 w-12 text-primary" />
          <p className="mt-4 text-text-muted">No flashcards yet. Add your first one!</p>
          <Link href={`/decks/${id}/cards/new`} className="mt-4">
            <Button>
              <Plus className="h-4 w-4" /> Add Card
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {cards.map((card) => (
            <FlashcardListItem key={card.id} card={card} deckId={id} />
          ))}
        </div>
      )}

      <Modal open={showDelete} onClose={() => setShowDelete(false)} title="Delete Deck?">
        <p className="mb-4 text-text-muted">
          This will permanently delete &quot;{deck.title}&quot; and all its flashcards.
        </p>
        <div className="flex gap-3">
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
          <Button variant="ghost" onClick={() => setShowDelete(false)}>
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
