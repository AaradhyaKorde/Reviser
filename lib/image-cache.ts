import type { Flashcard } from "@/lib/types";
import type { IRepository } from "@/lib/repository/types";

const blobCache = new Map<string, Blob>();

function cacheKey(deckId: string, imageId: string): string {
  return `${deckId}:${imageId}`;
}

export function getCachedBlob(deckId: string, imageId: string): Blob | undefined {
  return blobCache.get(cacheKey(deckId, imageId));
}

export function setCachedBlob(deckId: string, imageId: string, blob: Blob): void {
  blobCache.set(cacheKey(deckId, imageId), blob);
}

export async function getOrFetchImage(
  repo: IRepository,
  deckId: string,
  imageId: string
): Promise<Blob | undefined> {
  const cached = getCachedBlob(deckId, imageId);
  if (cached) return cached;

  const img = await repo.getImage(imageId, deckId);
  if (!img) return undefined;

  setCachedBlob(deckId, imageId, img.blob);
  return img.blob;
}

export function prefetchImages(repo: IRepository, cards: Flashcard[]): void {
  const seen = new Set<string>();
  for (const card of cards) {
    const ids = [...card.front.imageIds, ...card.back.imageIds];
    for (const imageId of ids) {
      const key = cacheKey(card.deckId, imageId);
      if (seen.has(key) || blobCache.has(key)) continue;
      seen.add(key);
      getOrFetchImage(repo, card.deckId, imageId).catch(() => {});
    }
  }
}
