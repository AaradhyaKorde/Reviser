import type { Deck, Flashcard, StudySession } from "@/lib/types";

export interface CollectionSnapshot {
  decks: Deck[];
  cards: Flashcard[];
  sessions: StudySession[];
  loadedAt: number;
}

export type SnapshotFetcher = () => Promise<CollectionSnapshot>;

export class CollectionCache {
  private snapshot: CollectionSnapshot | null = null;
  private inflight: Promise<CollectionSnapshot> | null = null;

  get isLoaded(): boolean {
    return this.snapshot !== null;
  }

  get(): CollectionSnapshot | null {
    return this.snapshot;
  }

  async ensureLoaded(fetchFn: SnapshotFetcher): Promise<CollectionSnapshot> {
    if (this.snapshot) return this.snapshot;
    if (this.inflight) return this.inflight;

    this.inflight = fetchFn()
      .then((data) => {
        this.snapshot = data;
        return data;
      })
      .finally(() => {
        this.inflight = null;
      });

    return this.inflight;
  }

  invalidate(): void {
    this.snapshot = null;
    this.inflight = null;
  }

  patchDeck(deck: Deck): void {
    if (!this.snapshot) return;
    const idx = this.snapshot.decks.findIndex((d) => d.id === deck.id);
    if (idx >= 0) this.snapshot.decks[idx] = deck;
    else this.snapshot.decks.push(deck);
  }

  removeDeck(id: string): void {
    if (!this.snapshot) return;
    this.snapshot.decks = this.snapshot.decks.filter((d) => d.id !== id);
    this.snapshot.cards = this.snapshot.cards.filter((c) => c.deckId !== id);
    this.snapshot.sessions = this.snapshot.sessions.filter((s) => s.deckId !== id);
  }

  patchCard(card: Flashcard): void {
    if (!this.snapshot) return;
    const idx = this.snapshot.cards.findIndex((c) => c.id === card.id);
    if (idx >= 0) this.snapshot.cards[idx] = card;
    else this.snapshot.cards.push(card);
  }

  removeCard(id: string): void {
    if (!this.snapshot) return;
    this.snapshot.cards = this.snapshot.cards.filter((c) => c.id !== id);
  }

  appendSession(session: StudySession): void {
    if (!this.snapshot) return;
    this.snapshot.sessions.push(session);
  }
}
