import { v4 as uuidv4 } from "uuid";
import { db } from "@/lib/db/schema";
import { isDue } from "@/lib/spaced-repetition";
import type {
  CardFilterOption,
  DashboardStats,
  Deck,
  DeckSortOption,
  DeckWithStats,
  Difficulty,
  Flashcard,
  StoredImage,
  StudySession,
} from "@/lib/types";
import type { IRepository } from "./types";
import { blobToBase64, base64ToBlob } from "@/lib/compress-image";

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function isSameDay(a: number, b: number): boolean {
  return startOfDay(a) === startOfDay(b);
}

export class LocalRepository implements IRepository {
  async getDecks(options?: {
    search?: string;
    subject?: string;
    tag?: string;
    color?: string;
    sort?: DeckSortOption;
  }): Promise<DeckWithStats[]> {
    let decks = await db.decks.toArray();
    const now = Date.now();

    if (options?.search) {
      const q = options.search.toLowerCase();
      decks = decks.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q)) ||
          (d.description?.toLowerCase().includes(q) ?? false)
      );
    }
    if (options?.subject) decks = decks.filter((d) => d.subject === options.subject);
    if (options?.tag) decks = decks.filter((d) => d.tags.includes(options.tag!));
    if (options?.color) decks = decks.filter((d) => d.color === options.color);

    const withStats: DeckWithStats[] = await Promise.all(
      decks.map(async (deck) => {
        const cards = await db.flashcards.where("deckId").equals(deck.id).toArray();
        const sessions = await db.sessions.where("deckId").equals(deck.id).toArray();
        const lastStudiedAt =
          sessions.length > 0 ? Math.max(...sessions.map((s) => s.completedAt)) : null;
        return {
          ...deck,
          cardCount: cards.length,
          dueCount: cards.filter((c) => isDue(c.nextReviewAt, now)).length,
          lastStudiedAt,
        };
      })
    );

    const sort = options?.sort ?? "created";
    withStats.sort((a, b) => {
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

    return withStats;
  }

  async getDeck(id: string): Promise<Deck | undefined> {
    return db.decks.get(id);
  }

  async createDeck(data: Omit<Deck, "id" | "createdAt" | "updatedAt">): Promise<Deck> {
    const now = Date.now();
    const deck: Deck = { ...data, id: uuidv4(), createdAt: now, updatedAt: now };
    await db.decks.add(deck);
    return deck;
  }

  async updateDeck(id: string, data: Partial<Omit<Deck, "id" | "createdAt">>): Promise<Deck> {
    const existing = await db.decks.get(id);
    if (!existing) throw new Error("Deck not found");
    const updated = { ...existing, ...data, updatedAt: Date.now() };
    await db.decks.put(updated);
    return updated;
  }

  async deleteDeck(id: string): Promise<void> {
    const cards = await db.flashcards.where("deckId").equals(id).toArray();
    const imageIds = cards.flatMap((c) => [...c.front.imageIds, ...c.back.imageIds]);
    await db.transaction("rw", [db.decks, db.flashcards, db.images, db.sessions], async () => {
      await db.flashcards.where("deckId").equals(id).delete();
      await db.sessions.where("deckId").equals(id).delete();
      for (const imgId of imageIds) await db.images.delete(imgId);
      await db.decks.delete(id);
    });
  }

  async getFlashcards(
    deckId: string,
    filter: CardFilterOption = "all",
    tag?: string
  ): Promise<Flashcard[]> {
    let cards = await db.flashcards.where("deckId").equals(deckId).toArray();
    const now = Date.now();

    if (filter === "due") cards = cards.filter((c) => isDue(c.nextReviewAt, now));
    else if (filter !== "all") cards = cards.filter((c) => c.difficulty === filter);

    if (tag) cards = cards.filter((c) => c.tags.includes(tag));

    return cards.sort((a, b) => a.createdAt - b.createdAt);
  }

  async getFlashcard(id: string): Promise<Flashcard | undefined> {
    return db.flashcards.get(id);
  }

  async createFlashcard(
    data: Omit<Flashcard, "id" | "createdAt" | "updatedAt">
  ): Promise<Flashcard> {
    const now = Date.now();
    const card: Flashcard = { ...data, id: uuidv4(), createdAt: now, updatedAt: now };
    await db.flashcards.add(card);
    return card;
  }

  async updateFlashcard(
    id: string,
    data: Partial<Omit<Flashcard, "id" | "createdAt">>
  ): Promise<Flashcard> {
    const existing = await db.flashcards.get(id);
    if (!existing) throw new Error("Flashcard not found");
    const updated = { ...existing, ...data, updatedAt: Date.now() };
    await db.flashcards.put(updated);
    return updated;
  }

  async deleteFlashcard(id: string): Promise<void> {
    const card = await db.flashcards.get(id);
    if (!card) return;
    const imageIds = [...card.front.imageIds, ...card.back.imageIds];
    await db.transaction("rw", [db.flashcards, db.images], async () => {
      for (const imgId of imageIds) await db.images.delete(imgId);
      await db.flashcards.delete(id);
    });
  }

  async getDueFlashcards(deckId?: string): Promise<Flashcard[]> {
    const now = Date.now();
    const cards = deckId
      ? await db.flashcards.where("deckId").equals(deckId).toArray()
      : await db.flashcards.toArray();
    return cards.filter((c) => isDue(c.nextReviewAt, now));
  }

  async rateFlashcard(id: string, difficulty: Difficulty, _existing?: Flashcard): Promise<Flashcard> {
    const now = Date.now();
    const existing = await db.flashcards.get(id);
    if (!existing) throw new Error("Flashcard not found");
    const { getNextReviewAt } = await import("@/lib/spaced-repetition");
    return this.updateFlashcard(id, {
      difficulty,
      nextReviewAt: getNextReviewAt(difficulty, now),
      lastReviewedAt: now,
      reviewCount: existing.reviewCount + 1,
    });
  }

  async saveImage(deckId: string, blob: Blob, mimeType: string): Promise<StoredImage> {
    const image: StoredImage = { id: uuidv4(), blob, mimeType, deckId };
    await db.images.add(image);
    return image;
  }

  async getImage(id: string, _deckId?: string): Promise<StoredImage | undefined> {
    return db.images.get(id);
  }

  async deleteImage(id: string, _deckId?: string): Promise<void> {
    await db.images.delete(id);
  }

  async createSession(data: Omit<StudySession, "id">): Promise<StudySession> {
    const session: StudySession = { ...data, id: uuidv4() };
    await db.sessions.add(session);
    return session;
  }

  async getSessions(deckId?: string): Promise<StudySession[]> {
    const sessions = deckId
      ? await db.sessions.where("deckId").equals(deckId).toArray()
      : await db.sessions.toArray();
    return sessions.sort((a, b) => b.completedAt - a.completedAt);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const now = Date.now();
    const decks = await db.decks.toArray();
    const cards = await db.flashcards.toArray();
    const sessions = await db.sessions.toArray();
    const dueToday = cards.filter((c) => isDue(c.nextReviewAt, now)).length;

    const subjectCounts = new Map<string, number>();
    for (const card of cards.filter((c) => isDue(c.nextReviewAt, now))) {
      const deck = decks.find((d) => d.id === card.deckId);
      const subject = deck?.subject ?? "Uncategorized";
      subjectCounts.set(subject, (subjectCounts.get(subject) ?? 0) + 1);
    }

    const dueBySubject = Array.from(subjectCounts.entries())
      .map(([subject, count]) => ({ subject, count }))
      .sort((a, b) => b.count - a.count);

    const streak = this.calculateStreak(sessions);

    return {
      totalDecks: decks.length,
      totalCards: cards.length,
      dueToday,
      streak,
      dueBySubject,
    };
  }

  private calculateStreak(sessions: StudySession[]): number {
    if (sessions.length === 0) return 0;

    const studyDays = new Set(sessions.map((s) => startOfDay(s.completedAt)));
    const sortedDays = Array.from(studyDays).sort((a, b) => b - a);

    let streak = 0;
    let checkDay = startOfDay(Date.now());

    if (!sortedDays.some((d) => isSameDay(d, checkDay))) {
      checkDay = startOfDay(Date.now() - 86400000);
    }

    for (const day of sortedDays) {
      if (day === checkDay) {
        streak++;
        checkDay -= 86400000;
      } else if (day < checkDay) {
        break;
      }
    }

    return streak;
  }

  async getAllTags(): Promise<string[]> {
    const decks = await db.decks.toArray();
    const cards = await db.flashcards.toArray();
    const tags = new Set<string>();
    decks.forEach((d) => d.tags.forEach((t) => tags.add(t)));
    cards.forEach((c) => c.tags.forEach((t) => tags.add(t)));
    return Array.from(tags).sort();
  }

  async exportDeck(deckId: string): Promise<string> {
    const deck = await db.decks.get(deckId);
    if (!deck) throw new Error("Deck not found");
    const cards = await db.flashcards.where("deckId").equals(deckId).toArray();
    const imageIds = new Set(cards.flatMap((c) => [...c.front.imageIds, ...c.back.imageIds]));
    const images: { id: string; data: string; mimeType: string }[] = [];

    for (const id of imageIds) {
      const img = await db.images.get(id);
      if (img) {
        images.push({ id, data: await blobToBase64(img.blob), mimeType: img.mimeType });
      }
    }

    return JSON.stringify({ version: 1, deck, cards, images }, null, 2);
  }

  async importDeck(json: string): Promise<Deck> {
    const data = JSON.parse(json) as {
      version: number;
      deck: Omit<Deck, "id" | "createdAt" | "updatedAt"> & { id?: string };
      cards: Omit<Flashcard, "id" | "createdAt" | "updatedAt" | "deckId">[];
      images?: { id: string; data: string; mimeType: string }[];
    };

    const now = Date.now();
    const newDeckId = uuidv4();
    const deck: Deck = {
      ...data.deck,
      id: newDeckId,
      title: `${data.deck.title} (imported)`,
      createdAt: now,
      updatedAt: now,
    };

    const idMap = new Map<string, string>();

    await db.transaction("rw", [db.decks, db.flashcards, db.images], async () => {
      await db.decks.add(deck);

      if (data.images) {
        for (const img of data.images) {
          const newId = uuidv4();
          idMap.set(img.id, newId);
          const blob = await base64ToBlob(img.data, img.mimeType);
          await db.images.add({ id: newId, blob, mimeType: img.mimeType, deckId: newDeckId });
        }
      }

      for (const card of data.cards) {
        const newCard: Flashcard = {
          ...card,
          id: uuidv4(),
          deckId: newDeckId,
          front: {
            ...card.front,
            imageIds: card.front.imageIds.map((id) => idMap.get(id) ?? id),
          },
          back: {
            ...card.back,
            imageIds: card.back.imageIds.map((id) => idMap.get(id) ?? id),
          },
          createdAt: now,
          updatedAt: now,
        };
        await db.flashcards.add(newCard);
      }
    });

    return deck;
  }
}

export const repository = new LocalRepository();
