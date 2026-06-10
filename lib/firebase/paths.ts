export const REVISER_COLLECTION = "reviser";

export function userDecksPath(userId: string) {
  return [REVISER_COLLECTION, userId, "decks"] as const;
}

export function userFlashcardsPath(userId: string) {
  return [REVISER_COLLECTION, userId, "flashcards"] as const;
}

export function userSessionsPath(userId: string) {
  return [REVISER_COLLECTION, userId, "sessions"] as const;
}

export function deckDocPath(userId: string, deckId: string) {
  return [...userDecksPath(userId), deckId] as const;
}

export function flashcardDocPath(userId: string, cardId: string) {
  return [...userFlashcardsPath(userId), cardId] as const;
}

export function sessionDocPath(userId: string, sessionId: string) {
  return [...userSessionsPath(userId), sessionId] as const;
}

export function imageStoragePath(
  userId: string,
  deckId: string,
  imageId: string,
  extension: string
): string {
  return `${REVISER_COLLECTION}/${userId}/images/${deckId}/${imageId}.${extension}`;
}

export function deckImagesFolderPath(userId: string, deckId: string): string {
  return `${REVISER_COLLECTION}/${userId}/images/${deckId}`;
}
