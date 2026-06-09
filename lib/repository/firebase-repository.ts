import type { IRepository } from "./types";

export class FirebaseRepository implements IRepository {
  constructor() {
    throw new Error(
      "FirebaseRepository is not implemented yet. Use LocalRepository for Phase 1."
    );
  }

  getDecks = notImplemented("getDecks");
  getDeck = notImplemented("getDeck");
  createDeck = notImplemented("createDeck");
  updateDeck = notImplemented("updateDeck");
  deleteDeck = notImplemented("deleteDeck");
  getFlashcards = notImplemented("getFlashcards");
  getFlashcard = notImplemented("getFlashcard");
  createFlashcard = notImplemented("createFlashcard");
  updateFlashcard = notImplemented("updateFlashcard");
  deleteFlashcard = notImplemented("deleteFlashcard");
  getDueFlashcards = notImplemented("getDueFlashcards");
  rateFlashcard = notImplemented("rateFlashcard");
  saveImage = notImplemented("saveImage");
  getImage = notImplemented("getImage");
  deleteImage = notImplemented("deleteImage");
  createSession = notImplemented("createSession");
  getSessions = notImplemented("getSessions");
  getDashboardStats = notImplemented("getDashboardStats");
  getAllTags = notImplemented("getAllTags");
  exportDeck = notImplemented("exportDeck");
  importDeck = notImplemented("importDeck");
}

function notImplemented(method: string) {
  return () => {
    throw new Error(`FirebaseRepository.${method} is not implemented yet.`);
  };
}
