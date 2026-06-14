import Dexie, { type EntityTable } from "dexie";
import type { Deck, Flashcard, StoredImage, StudySession } from "@/lib/types";

export class ReviserDB extends Dexie {
  decks!: EntityTable<Deck, "id">;
  flashcards!: EntityTable<Flashcard, "id">;
  images!: EntityTable<StoredImage, "id">;
  sessions!: EntityTable<StudySession, "id">;

  constructor() {
    super("ReviserDB");
    this.version(1).stores({
      decks: "id, title, subject, createdAt, updatedAt",
      flashcards: "id, deckId, difficulty, nextReviewAt, createdAt, updatedAt",
      images: "id, deckId",
      sessions: "id, deckId, completedAt, startedAt",
    });
    this.version(2).stores({
      decks: "id, title, subject, createdAt, updatedAt",
      flashcards: "id, deckId, difficulty, nextReviewAt, createdAt, updatedAt",
      images: "id, deckId, cachedAt",
      sessions: "id, deckId, completedAt, startedAt",
    });
  }
}

export const db = new ReviserDB();
