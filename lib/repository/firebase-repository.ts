import { v4 as uuidv4 } from "uuid";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getBytes,
  deleteObject,
  listAll,
} from "firebase/storage";
import { getFirebaseDb, getFirebaseStorage } from "@/lib/firebase/config";
import { stripUndefined } from "@/lib/firebase/sanitize";
import {
  userDecksPath,
  userFlashcardsPath,
  userSessionsPath,
  imageStoragePath,
  deckImagesFolderPath,
} from "@/lib/firebase/paths";
import { isDue, getNextReviewAt } from "@/lib/spaced-repetition";
import { blobToBase64, base64ToBlob } from "@/lib/compress-image";
import { getCachedBlob, setCachedBlob, setImageExtension, getImageExtension } from "@/lib/image-cache";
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
import { CollectionCache } from "./collection-cache";
import { buildDecksWithStats, deriveAllTags, filterAndSortDecks } from "./deck-filters";

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function isSameDay(a: number, b: number): boolean {
  return startOfDay(a) === startOfDay(b);
}

function extensionForMime(mimeType: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  return map[mimeType] ?? "bin";
}

export class FirebaseRepository implements IRepository {
  private cache = new CollectionCache();

  constructor(private userId: string) {}

  private get db() {
    const firestore = getFirebaseDb();
    if (!firestore) throw new Error("Firestore not available");
    return firestore;
  }

  private get storage() {
    const st = getFirebaseStorage();
    if (!st) throw new Error("Firebase Storage not available");
    return st;
  }

  private decksCol() {
    return collection(this.db, ...userDecksPath(this.userId));
  }

  private flashcardsCol() {
    return collection(this.db, ...userFlashcardsPath(this.userId));
  }

  private sessionsCol() {
    return collection(this.db, ...userSessionsPath(this.userId));
  }

  private imagePath(deckId: string, imageId: string, mimeType: string): string {
    return imageStoragePath(
      this.userId,
      deckId,
      imageId,
      extensionForMime(mimeType)
    );
  }

  private async fetchSnapshot() {
    const [decksSnap, cardsSnap, sessionsSnap] = await Promise.all([
      getDocs(this.decksCol()),
      getDocs(this.flashcardsCol()),
      getDocs(this.sessionsCol()),
    ]);
    return {
      decks: decksSnap.docs.map((d) => d.data() as Deck),
      cards: cardsSnap.docs.map((d) => d.data() as Flashcard),
      sessions: sessionsSnap.docs.map((d) => d.data() as StudySession),
      loadedAt: Date.now(),
    };
  }

  private async ensureSnapshot() {
    return this.cache.ensureLoaded(() => this.fetchSnapshot());
  }

  async getDecks(options?: {
    search?: string;
    subject?: string;
    tag?: string;
    color?: string;
    sort?: DeckSortOption;
  }): Promise<DeckWithStats[]> {
    const { decks, cards, sessions } = await this.ensureSnapshot();
    const withStats = buildDecksWithStats(decks, cards, sessions);
    return filterAndSortDecks(withStats, options);
  }

  async getDeck(id: string): Promise<Deck | undefined> {
    const cached = this.cache.get()?.decks.find((d) => d.id === id);
    if (cached) return cached;
    const snap = await getDoc(doc(this.decksCol(), id));
    return snap.exists() ? (snap.data() as Deck) : undefined;
  }

  async createDeck(data: Omit<Deck, "id" | "createdAt" | "updatedAt">): Promise<Deck> {
    const now = Date.now();
    const deck: Deck = { ...data, id: uuidv4(), createdAt: now, updatedAt: now };
    await setDoc(doc(this.decksCol(), deck.id), stripUndefined(deck));
    this.cache.patchDeck(deck);
    return deck;
  }

  async updateDeck(id: string, data: Partial<Omit<Deck, "id" | "createdAt">>): Promise<Deck> {
    const existing = await this.getDeck(id);
    if (!existing) throw new Error("Deck not found");
    const updated = { ...existing, ...data, updatedAt: Date.now() };
    await updateDoc(doc(this.decksCol(), id), stripUndefined(updated));
    this.cache.patchDeck(updated);
    return updated;
  }

  async deleteDeck(id: string): Promise<void> {
    const cards = await this.getFlashcards(id, "all");
    const imageIds = cards.flatMap((c) => [...c.front.imageIds, ...c.back.imageIds]);
    const uniqueImageIds = [...new Set(imageIds)];

    for (const card of cards) {
      await deleteDoc(doc(this.flashcardsCol(), card.id));
    }

    const sessionsSnap = await getDocs(
      query(this.sessionsCol(), where("deckId", "==", id))
    );
    for (const s of sessionsSnap.docs) {
      await deleteDoc(s.ref);
    }

    for (const imageId of uniqueImageIds) {
      await this.deleteImage(imageId, id);
    }

    await deleteDoc(doc(this.decksCol(), id));
    this.cache.removeDeck(id);
  }

  async getFlashcards(
    deckId: string,
    filter: CardFilterOption = "all",
    tag?: string
  ): Promise<Flashcard[]> {
    const now = Date.now();
    let cards: Flashcard[];

    if (this.cache.isLoaded) {
      const snapshot = this.cache.get()!;
      cards = snapshot.cards.filter((c) => c.deckId === deckId);
    } else {
      const snapshot = await getDocs(
        query(this.flashcardsCol(), where("deckId", "==", deckId))
      );
      cards = snapshot.docs.map((d) => d.data() as Flashcard);
    }

    if (filter === "due") cards = cards.filter((c) => isDue(c.nextReviewAt, now));
    else if (filter !== "all") cards = cards.filter((c) => c.difficulty === filter);

    if (tag) cards = cards.filter((c) => c.tags.includes(tag));

    return cards.sort((a, b) => a.createdAt - b.createdAt);
  }

  async getFlashcard(id: string): Promise<Flashcard | undefined> {
    const cached = this.cache.get()?.cards.find((c) => c.id === id);
    if (cached) return cached;
    const snap = await getDoc(doc(this.flashcardsCol(), id));
    return snap.exists() ? (snap.data() as Flashcard) : undefined;
  }

  async createFlashcard(
    data: Omit<Flashcard, "id" | "createdAt" | "updatedAt">
  ): Promise<Flashcard> {
    const now = Date.now();
    const card: Flashcard = { ...data, id: uuidv4(), createdAt: now, updatedAt: now };
    await setDoc(doc(this.flashcardsCol(), card.id), stripUndefined(card));
    this.cache.patchCard(card);
    return card;
  }

  async updateFlashcard(
    id: string,
    data: Partial<Omit<Flashcard, "id" | "createdAt">>
  ): Promise<Flashcard> {
    const existing = await this.getFlashcard(id);
    if (!existing) throw new Error("Flashcard not found");
    const updated = { ...existing, ...data, updatedAt: Date.now() };
    await updateDoc(doc(this.flashcardsCol(), id), stripUndefined(updated));
    this.cache.patchCard(updated);
    return updated;
  }

  async deleteFlashcard(id: string): Promise<void> {
    const card = await this.getFlashcard(id);
    if (!card) return;
    const imageIds = [...new Set([...card.front.imageIds, ...card.back.imageIds])];
    for (const imageId of imageIds) {
      await this.deleteImage(imageId, card.deckId);
    }
    await deleteDoc(doc(this.flashcardsCol(), id));
    this.cache.removeCard(id);
  }

  async getDueFlashcards(deckId?: string): Promise<Flashcard[]> {
    const now = Date.now();
    let cards: Flashcard[];
    if (deckId) {
      cards = await this.getFlashcards(deckId, "all");
    } else {
      const { cards: allCards } = await this.ensureSnapshot();
      cards = allCards;
    }
    return cards.filter((c) => isDue(c.nextReviewAt, now));
  }

  async rateFlashcard(
    id: string,
    difficulty: Difficulty,
    existing?: Flashcard
  ): Promise<Flashcard> {
    const now = Date.now();
    const card = existing ?? (await this.getFlashcard(id));
    if (!card) throw new Error("Flashcard not found");
    const patch = {
      difficulty,
      nextReviewAt: getNextReviewAt(difficulty, now),
      lastReviewedAt: now,
      reviewCount: card.reviewCount + 1,
      updatedAt: now,
    };
    await updateDoc(doc(this.flashcardsCol(), id), stripUndefined(patch));
    const updated: Flashcard = { ...card, ...patch };
    this.cache.patchCard(updated);
    return updated;
  }

  async saveImage(deckId: string, blob: Blob, mimeType: string): Promise<StoredImage> {
    const id = uuidv4();
    const ext = extensionForMime(mimeType);
    const storagePath = this.imagePath(deckId, id, mimeType);
    const storageRef = ref(this.storage, storagePath);
    await uploadBytes(storageRef, blob, {
      contentType: mimeType,
      customMetadata: { deckId, imageId: id, extension: ext },
    });
    setCachedBlob(deckId, id, blob);
    setImageExtension(deckId, id, ext);
    return { id, blob, mimeType, deckId, storagePath };
  }

  async getImage(id: string, deckIdHint?: string): Promise<StoredImage | undefined> {
    if (deckIdHint) {
      const cached = getCachedBlob(deckIdHint, id);
      if (cached) {
        return { id, blob: cached, mimeType: cached.type, deckId: deckIdHint };
      }
      const img = await this.fetchImageById(id, deckIdHint);
      if (img) setCachedBlob(deckIdHint, id, img.blob);
      return img;
    }

    const snapshot = this.cache.get();
    const deckIds = snapshot?.decks.map((d) => d.id) ?? [];
    if (deckIds.length === 0) {
      const deckSnap = await getDocs(this.decksCol());
      deckIds.push(...deckSnap.docs.map((d) => d.id));
    }
    for (const deckId of deckIds) {
      const cached = getCachedBlob(deckId, id);
      if (cached) {
        return { id, blob: cached, mimeType: cached.type, deckId };
      }
      const img = await this.fetchImageById(id, deckId);
      if (img) {
        setCachedBlob(deckId, id, img.blob);
        return img;
      }
    }
    return undefined;
  }

  private async fetchImageById(
    imageId: string,
    deckId: string
  ): Promise<StoredImage | undefined> {
    const knownExt = getImageExtension(deckId, imageId);
    const extensions = knownExt
      ? [knownExt]
      : ["webp", "jpg", "png", "gif", "bin"];

    for (const ext of extensions) {
      const storagePath = imageStoragePath(this.userId, deckId, imageId, ext);
      try {
        const storageRef = ref(this.storage, storagePath);
        const bytes = await getBytes(storageRef);
        const mimeType =
          ext === "jpg"
            ? "image/jpeg"
            : ext === "png"
              ? "image/png"
              : ext === "webp"
                ? "image/webp"
                : ext === "gif"
                  ? "image/gif"
                  : "application/octet-stream";
        const blob = new Blob([bytes], { type: mimeType });
        setImageExtension(deckId, imageId, ext);
        return { id: imageId, blob, mimeType, deckId, storagePath };
      } catch {
        if (knownExt) break;
      }
    }
    return undefined;
  }

  async deleteImage(id: string, deckIdHint?: string): Promise<void> {
    if (deckIdHint) {
      await this.deleteImageFromStorage(id, deckIdHint);
      return;
    }
    const snapshot = this.cache.get();
    const deckIds = snapshot?.decks.map((d) => d.id) ?? [];
    if (deckIds.length === 0) {
      const deckSnap = await getDocs(this.decksCol());
      deckIds.push(...deckSnap.docs.map((d) => d.id));
    }
    for (const deckId of deckIds) {
      const deleted = await this.deleteImageFromStorage(id, deckId);
      if (deleted) return;
    }
  }

  private async deleteImageFromStorage(
    imageId: string,
    deckId: string
  ): Promise<boolean> {
    const extensions = ["jpg", "png", "webp", "gif", "bin"];
    for (const ext of extensions) {
      const storagePath = imageStoragePath(this.userId, deckId, imageId, ext);
      try {
        await deleteObject(ref(this.storage, storagePath));
        return true;
      } catch {
        // try next
      }
    }
    return false;
  }

  async createSession(data: Omit<StudySession, "id">): Promise<StudySession> {
    const session: StudySession = { ...data, id: uuidv4() };
    await setDoc(doc(this.sessionsCol(), session.id), stripUndefined(session));
    this.cache.appendSession(session);
    return session;
  }

  async getSessions(deckId?: string): Promise<StudySession[]> {
    const { sessions } = await this.ensureSnapshot();
    const filtered = deckId ? sessions.filter((s) => s.deckId === deckId) : sessions;
    return filtered.sort((a, b) => b.completedAt - a.completedAt);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const now = Date.now();
    const { decks, cards, sessions } = await this.ensureSnapshot();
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

    return {
      totalDecks: decks.length,
      totalCards: cards.length,
      dueToday,
      streak: this.calculateStreak(sessions),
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
    const { decks, cards } = await this.ensureSnapshot();
    return deriveAllTags(decks, cards);
  }

  async exportDeck(deckId: string): Promise<string> {
    const deck = await this.getDeck(deckId);
    if (!deck) throw new Error("Deck not found");
    const cards = await this.getFlashcards(deckId, "all");
    const imageIds = new Set(cards.flatMap((c) => [...c.front.imageIds, ...c.back.imageIds]));
    const images: { id: string; data: string; mimeType: string }[] = [];

    for (const id of imageIds) {
      const img = await this.getImage(id, deckId);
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

    await setDoc(doc(this.decksCol(), deck.id), stripUndefined(deck));

    const idMap = new Map<string, string>();

    if (data.images) {
      for (const img of data.images) {
        const blob = await base64ToBlob(img.data, img.mimeType);
        const saved = await this.saveImage(newDeckId, blob, img.mimeType);
        idMap.set(img.id, saved.id);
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
      await setDoc(doc(this.flashcardsCol(), newCard.id), stripUndefined(newCard));
    }

    this.cache.invalidate();
    return deck;
  }

  async hasAnyDecks(): Promise<boolean> {
    if (this.cache.isLoaded) {
      return (this.cache.get()?.decks.length ?? 0) > 0;
    }
    const snapshot = await getDocs(this.decksCol());
    return !snapshot.empty;
  }

  async deleteAllImagesForDeck(deckId: string): Promise<void> {
    try {
      const folderRef = ref(this.storage, deckImagesFolderPath(this.userId, deckId));
      const listing = await listAll(folderRef);
      await Promise.all(listing.items.map((item) => deleteObject(item)));
    } catch {
      // folder may not exist
    }
  }
}
