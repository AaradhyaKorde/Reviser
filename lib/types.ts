export const NEET_SUBJECTS = [
  "Anatomy",
  "Physiology",
  "Biochemistry",
  "Pathology",
  "Pharmacology",
  "Microbiology",
  "Forensic Medicine",
  "SPM",
  "ENT",
  "Ophthalmology",
  "Medicine",
  "Surgery",
  "OBG",
  "Pediatrics",
  "Psychiatry",
  "Dermatology",
  "Radiology",
  "Anesthesia",
  "Orthopedics",
] as const;

export type NeetSubject = (typeof NEET_SUBJECTS)[number];

export const TAG_SUGGESTIONS = [
  "high-yield",
  "pyq",
  "image-based",
  "pharma",
  "clinical",
  "anatomy-diagram",
  "mnemonic",
  "inicet",
  "neet-pg",
] as const;

export const COLOR_PRESETS = [
  "#dcfce7",
  "#bbf7d0",
  "#86efac",
  "#4ade80",
  "#22c55e",
  "#16a34a",
  "#15803d",
  "#a7f3d0",
  "#6ee7b7",
  "#fef08a",
  "#fde68a",
  "#fbcfe8",
  "#ddd6fe",
  "#bfdbfe",
  "#fed7aa",
  "#fecaca",
] as const;

export type Difficulty = "easy" | "medium" | "hard";

export interface Deck {
  id: string;
  title: string;
  description?: string;
  color: string;
  tags: string[];
  subject?: NeetSubject;
  createdAt: number;
  updatedAt: number;
}

export interface CardSide {
  text: string;
  imageIds: string[];
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: CardSide;
  back: CardSide;
  color?: string;
  tags: string[];
  difficulty: Difficulty | null;
  nextReviewAt: number | null;
  lastReviewedAt: number | null;
  reviewCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface StoredImage {
  id: string;
  blob: Blob;
  mimeType: string;
  deckId: string;
  storagePath?: string;
  cachedAt?: number;
}

export interface SessionRating {
  cardId: string;
  difficulty: Difficulty;
}

export interface StudySession {
  id: string;
  deckId: string;
  startedAt: number;
  completedAt: number;
  durationMs: number;
  cardsReviewed: number;
  ratings: SessionRating[];
}

export interface DeckWithStats extends Deck {
  cardCount: number;
  dueCount: number;
  lastStudiedAt: number | null;
}

export interface DashboardStats {
  totalDecks: number;
  totalCards: number;
  dueToday: number;
  streak: number;
  dueBySubject: { subject: string; count: number }[];
}

export type DeckSortOption = "name" | "created" | "due" | "lastStudied";
export type CardFilterOption = "all" | "due" | "easy" | "medium" | "hard";
