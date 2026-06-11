import type {
  CardFilterOption,
  DashboardStats,
  Deck,
  DeckSortOption,
  DeckWithStats,
  Difficulty,
  Flashcard,
  SessionRating,
  StoredImage,
  StudySession,
} from "@/lib/types";
import { getNextReviewAt, isDue } from "@/lib/spaced-repetition";

export interface IRepository {
  // Decks
  getDecks(options?: {
    search?: string;
    subject?: string;
    tag?: string;
    color?: string;
    sort?: DeckSortOption;
  }): Promise<DeckWithStats[]>;
  getDeck(id: string): Promise<Deck | undefined>;
  createDeck(data: Omit<Deck, "id" | "createdAt" | "updatedAt">): Promise<Deck>;
  updateDeck(id: string, data: Partial<Omit<Deck, "id" | "createdAt">>): Promise<Deck>;
  deleteDeck(id: string): Promise<void>;

  // Flashcards
  getFlashcards(deckId: string, filter?: CardFilterOption, tag?: string): Promise<Flashcard[]>;
  getFlashcard(id: string): Promise<Flashcard | undefined>;
  createFlashcard(data: Omit<Flashcard, "id" | "createdAt" | "updatedAt">): Promise<Flashcard>;
  updateFlashcard(
    id: string,
    data: Partial<Omit<Flashcard, "id" | "createdAt">>
  ): Promise<Flashcard>;
  deleteFlashcard(id: string): Promise<void>;
  getDueFlashcards(deckId?: string): Promise<Flashcard[]>;
  rateFlashcard(id: string, difficulty: Difficulty, existing?: Flashcard): Promise<Flashcard>;

  // Images
  saveImage(deckId: string, blob: Blob, mimeType: string): Promise<StoredImage>;
  getImage(id: string, deckId?: string): Promise<StoredImage | undefined>;
  deleteImage(id: string, deckId?: string): Promise<void>;

  // Sessions
  createSession(data: Omit<StudySession, "id">): Promise<StudySession>;
  getSessions(deckId?: string): Promise<StudySession[]>;

  // Stats & utilities
  getDashboardStats(): Promise<DashboardStats>;
  getAllTags(): Promise<string[]>;
  exportDeck(deckId: string): Promise<string>;
  importDeck(json: string): Promise<Deck>;
}

export type { SessionRating };

export { getNextReviewAt, isDue };
