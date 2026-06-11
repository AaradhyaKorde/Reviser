"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useRepository } from "@/lib/repository/context";
import type { DeckSortOption, DeckWithStats } from "@/lib/types";
import { filterAndSortDecks } from "@/lib/repository/deck-filters";
import { DeckCard } from "@/components/deck/DeckCard";
import { DeckFilters } from "@/components/deck/DeckFilters";
import { Button } from "@/components/ui/Button";
import { StudyBuddy } from "@/components/mascots";

export default function DecksPage() {
  const repo = useRepository();
  const [allDecks, setAllDecks] = useState<DeckWithStats[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<DeckSortOption>("created");
  const [subject, setSubject] = useState("");
  const [tag, setTag] = useState("");
  const [color, setColor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([repo.getDecks(), repo.getAllTags()])
      .then(([decks, tags]) => {
        setAllDecks(decks);
        setAllTags(tags);
      })
      .catch(() => setError("Failed to load decks. Please try again."))
      .finally(() => setLoading(false));
  }, [repo]);

  const decks = useMemo(
    () => filterAndSortDecks(allDecks, { search, sort, subject, tag, color }),
    [allDecks, search, sort, subject, tag, color]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-text">My Decks 📚</h1>
          <p className="text-text-muted">Organize your NEET PG study material</p>
        </div>
        <Link href="/decks/new">
          <Button>
            <Plus className="h-4 w-4" /> New Deck
          </Button>
        </Link>
      </div>

      <DeckFilters
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        subject={subject}
        onSubjectChange={setSubject}
        tag={tag}
        onTagChange={setTag}
        color={color}
        onColorChange={setColor}
        allTags={allTags}
      />

      {loading ? (
        <p className="animate-pulse text-center text-text-muted py-16">Loading decks...</p>
      ) : decks.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <StudyBuddy className="h-20 w-20" />
          <p className="mt-4 text-text-muted">No decks found. Create one to get started!</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => (
            <DeckCard key={deck.id} deck={deck} />
          ))}
        </div>
      )}
    </div>
  );
}
