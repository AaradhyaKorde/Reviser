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

  async getDecks(options?: {
    search?: string;
    subject?: string;
    tag?: string;
    color?: string;
    sort?: DeckSortOption;
  }): Promise<DeckWithStats[]> {
    const now = Date.now();
    const snapshot = await getDocs(this.decksCol());
    let decks = snapshot.docs.map((d) => d.data() as Deck);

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

    const [allCards, allSessions] = await Promise.all([
      getDocs(this.flashcardsCol()),
      getDocs(this.sessionsCol()),
    ]);
    const cards = allCards.docs.map((d) => d.data() as Flashcard);
    const sessions = allSessions.docs.map((d) => d.data() as StudySession);

    const withStats: DeckWithStats[] = decks.map((deck) => {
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
    const snap = await getDoc(doc(this.decksCol(), id));
    return snap.exists() ? (snap.data() as Deck) : undefined;
  }

  async createDeck(data: Omit<Deck, "id" | "createdAt" | "updatedAt">): Promise<Deck> {
    const now = Date.now();
    const deck: Deck = { ...data, id: uuidv4(), createdAt: now, updatedAt: now };
    await setDoc(doc(this.decksCol(), deck.id), stripUndefined(deck));
    return deck;
  }

  async updateDeck(id: string, data: Partial<Omit<Deck, "id" | "createdAt">>): Promise<Deck> {
    const existing = await this.getDeck(id);
    if (!existing) throw new Error("Deck not found");
    const updated = { ...existing, ...data, updatedAt: Date.now() };
    await updateDoc(doc(this.decksCol(), id), stripUndefined(updated));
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
  }

  async getFlashcards(
    deckId: string,
    filter: CardFilterOption = "all",
    tag?: string
  ): Promise<Flashcard[]> {
    const now = Date.now();
    const snapshot = await getDocs(
      query(this.flashcardsCol(), where("deckId", "==", deckId))
    );
    let cards = snapshot.docs.map((d) => d.data() as Flashcard);

    if (filter === "due") cards = cards.filter((c) => isDue(c.nextReviewAt, now));
    else if (filter !== "all") cards = cards.filter((c) => c.difficulty === filter);

    if (tag) cards = cards.filter((c) => c.tags.includes(tag));

    return cards.sort((a, b) => a.createdAt - b.createdAt);
  }

  async getFlashcard(id: string): Promise<Flashcard | undefined> {
    const snap = await getDoc(doc(this.flashcardsCol(), id));
    return snap.exists() ? (snap.data() as Flashcard) : undefined;
  }

  async createFlashcard(
    data: Omit<Flashcard, "id" | "createdAt" | "updatedAt">
  ): Promise<Flashcard> {
    const now = Date.now();
    const card: Flashcard = { ...data, id: uuidv4(), createdAt: now, updatedAt: now };
    await setDoc(doc(this.flashcardsCol(), card.id), stripUndefined(card));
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
  }

  async getDueFlashcards(deckId?: string): Promise<Flashcard[]> {
    const now = Date.now();
    let cards: Flashcard[];
    if (deckId) {
      cards = await this.getFlashcards(deckId, "all");
    } else {
      const snapshot = await getDocs(this.flashcardsCol());
      cards = snapshot.docs.map((d) => d.data() as Flashcard);
    }
    return cards.filter((c) => isDue(c.nextReviewAt, now));
  }

  async rateFlashcard(id: string, difficulty: Difficulty): Promise<Flashcard> {
    const now = Date.now();
    const existing = await this.getFlashcard(id);
    if (!existing) throw new Error("Flashcard not found");
    return this.updateFlashcard(id, {
      difficulty,
      nextReviewAt: getNextReviewAt(difficulty, now),
      lastReviewedAt: now,
      reviewCount: existing.reviewCount + 1,
    });
  }

  async saveImage(deckId: string, blob: Blob, mimeType: string): Promise<StoredImage> {
    const id = uuidv4();
    const storagePath = this.imagePath(deckId, id, mimeType);
    const storageRef = ref(this.storage, storagePath);
    await uploadBytes(storageRef, blob, {
      contentType: mimeType,
      customMetadata: { deckId, imageId: id },
    });
    return { id, blob, mimeType, deckId, storagePath };
  }

  async getImage(id: string, deckIdHint?: string): Promise<StoredImage | undefined> {
    if (deckIdHint) {
      return this.fetchImageById(id, deckIdHint);
    }
    const deckSnap = await getDocs(this.decksCol());
    for (const deckDoc of deckSnap.docs) {
      const img = await this.fetchImageById(id, deckDoc.id);
      if (img) return img;
    }
    return undefined;
  }

  private async fetchImageById(
    imageId: string,
    deckId: string
  ): Promise<StoredImage | undefined> {
    const extensions = ["jpg", "png", "webp", "gif", "bin"];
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
        return { id: imageId, blob, mimeType, deckId, storagePath };
      } catch {
        // try next extension
      }
    }
    return undefined;
  }

  async deleteImage(id: string, deckIdHint?: string): Promise<void> {
    if (deckIdHint) {
      await this.deleteImageFromStorage(id, deckIdHint);
      return;
    }
    const deckSnap = await getDocs(this.decksCol());
    for (const deckDoc of deckSnap.docs) {
      const deleted = await this.deleteImageFromStorage(id, deckDoc.id);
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
    return session;
  }

  async getSessions(deckId?: string): Promise<StudySession[]> {
    let snapshot;
    if (deckId) {
      snapshot = await getDocs(query(this.sessionsCol(), where("deckId", "==", deckId)));
    } else {
      snapshot = await getDocs(this.sessionsCol());
    }
    return snapshot.docs
      .map((d) => d.data() as StudySession)
      .sort((a, b) => b.completedAt - a.completedAt);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const now = Date.now();
    const [decksSnap, cardsSnap, sessionsSnap] = await Promise.all([
      getDocs(this.decksCol()),
      getDocs(this.flashcardsCol()),
      getDocs(this.sessionsCol()),
    ]);
    const decks = decksSnap.docs.map((d) => d.data() as Deck);
    const cards = cardsSnap.docs.map((d) => d.data() as Flashcard);
    const sessions = sessionsSnap.docs.map((d) => d.data() as StudySession);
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
    const [decksSnap, cardsSnap] = await Promise.all([
      getDocs(this.decksCol()),
      getDocs(this.flashcardsCol()),
    ]);
    const tags = new Set<string>();
    decksSnap.docs.forEach((d) => (d.data() as Deck).tags.forEach((t) => tags.add(t)));
    cardsSnap.docs.forEach((d) =>
      (d.data() as Flashcard).tags.forEach((t) => tags.add(t))
    );
    return Array.from(tags).sort();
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

    return deck;
  }

  async hasAnyDecks(): Promise<boolean> {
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
