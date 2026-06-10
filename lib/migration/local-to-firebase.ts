import { db } from "@/lib/db/schema";
import type { FirebaseRepository } from "@/lib/repository/firebase-repository";
import { doc, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/config";
import { stripUndefined } from "@/lib/firebase/sanitize";
import {
  deckDocPath,
  flashcardDocPath,
  sessionDocPath,
} from "@/lib/firebase/paths";

const MIGRATION_KEY = "reviser-firebase-migration-done";

export function isMigrationDone(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(MIGRATION_KEY) === "1";
}

export function dismissMigration(): void {
  localStorage.setItem(MIGRATION_KEY, "1");
}

export async function hasLocalData(): Promise<boolean> {
  const deckCount = await db.decks.count();
  return deckCount > 0;
}

export async function shouldOfferMigration(
  firebaseRepo: FirebaseRepository
): Promise<boolean> {
  if (isMigrationDone()) return false;
  const [local, cloud] = await Promise.all([
    hasLocalData(),
    firebaseRepo.hasAnyDecks(),
  ]);
  return local && !cloud;
}

export async function migrateLocalToFirebase(
  firebaseRepo: FirebaseRepository,
  userId: string
): Promise<{ decks: number; cards: number; sessions: number }> {
  const firestore = getFirebaseDb();
  if (!firestore) throw new Error("Firestore not available");

  const decks = await db.decks.toArray();
  const cards = await db.flashcards.toArray();
  const sessions = await db.sessions.toArray();
  const images = await db.images.toArray();

  const imageIdMap = new Map<string, string>();

  for (const deck of decks) {
    await setDoc(
      doc(firestore, ...deckDocPath(userId, deck.id)),
      stripUndefined(deck)
    );
  }

  for (const image of images) {
    const saved = await firebaseRepo.saveImage(image.deckId, image.blob, image.mimeType);
    imageIdMap.set(image.id, saved.id);
  }

  for (const card of cards) {
    const migrated: typeof card = {
      ...card,
      front: {
        ...card.front,
        imageIds: card.front.imageIds.map((id) => imageIdMap.get(id) ?? id),
      },
      back: {
        ...card.back,
        imageIds: card.back.imageIds.map((id) => imageIdMap.get(id) ?? id),
      },
    };
    await setDoc(
      doc(firestore, ...flashcardDocPath(userId, card.id)),
      stripUndefined(migrated)
    );
  }

  for (const session of sessions) {
    await setDoc(
      doc(firestore, ...sessionDocPath(userId, session.id)),
      stripUndefined(session)
    );
  }

  localStorage.setItem(MIGRATION_KEY, "1");

  return {
    decks: decks.length,
    cards: cards.length,
    sessions: sessions.length,
  };
}
