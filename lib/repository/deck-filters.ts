import { isDue } from "@/lib/spaced-repetition";
import type { Deck, DeckSortOption, DeckWithStats, Flashcard, StudySession } from "@/lib/types";

export interface DeckFilterOptions {
  search?: string;
  subject?: string;
  tag?: string;
  color?: string;
  sort?: DeckSortOption;
}

export function buildDecksWithStats(
  decks: Deck[],
  cards: Flashcard[],
  sessions: StudySession[],
  now = Date.now()
): DeckWithStats[] {
  return decks.map((deck) => {
    const deckCards = cards.filter((c) => c.deckId === deck.id);
    const deckSessions = sessions.filter((s) => s.deckId === deck.id);
    const lastStudiedAt =
      deckSessions.length > 0
        ? Math.max(...deckSessions.map((s) => s.completedAt))
        : null;
    return {
      ...deck,
      cardCount: deckCards.length,
      dueCount: deckCards.filter((c) => isDue(c.nextReviewAt, now)).length,
      lastStudiedAt,
    };
  });
}

export function filterAndSortDecks(
  decks: DeckWithStats[],
  options?: DeckFilterOptions
): DeckWithStats[] {
  let result = [...decks];

  if (options?.search) {
    const q = options.search.toLowerCase();
    result = result.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q)) ||
        (d.description?.toLowerCase().includes(q) ?? false)
    );
  }
  if (options?.subject) result = result.filter((d) => d.subject === options.subject);
  if (options?.tag) result = result.filter((d) => d.tags.includes(options.tag!));
  if (options?.color) result = result.filter((d) => d.color === options.color);

  const sort = options?.sort ?? "created";
  result.sort((a, b) => {
    switch (sort) {
      case "name":
        return a.title.localeCompare(b.title);
      case "due":
        return b.dueCount - a.dueCount;
      case "lastStudied":
        return (b.lastStudiedAt ?? 0) - (a.lastStudiedAt ?? 0);
      default:
        return b.createdAt - a.createdAt;
    }
  });

  return result;
}

export function deriveAllTags(decks: Deck[], cards: Flashcard[]): string[] {
  const tags = new Set<string>();
  decks.forEach((d) => d.tags.forEach((t) => tags.add(t)));
  cards.forEach((c) => c.tags.forEach((t) => tags.add(t)));
  return Array.from(tags).sort();
}
