import type { Flashcard } from "@/lib/types";
import type { IRepository } from "@/lib/repository/types";
import { db } from "@/lib/db/schema";

const blobCache = new Map<string, Blob>();
const extCache = new Map<string, string>();
const inflight = new Map<string, Promise<Blob | undefined>>();

const PREFETCH_CONCURRENCY = 4;
const MAX_CACHE_IMAGES = 200;
const RETRY_DELAYS = [300, 800];

function cacheKey(deckId: string, imageId: string): string {
  return `${deckId}:${imageId}`;
}

function parseCacheKey(key: string): { deckId: string; imageId: string } {
  const colonIdx = key.indexOf(":");
  return { deckId: key.slice(0, colonIdx), imageId: key.slice(colonIdx + 1) };
}

export function getCachedBlob(deckId: string, imageId: string): Blob | undefined {
  return blobCache.get(cacheKey(deckId, imageId));
}

export function setCachedBlob(deckId: string, imageId: string, blob: Blob): void {
  blobCache.set(cacheKey(deckId, imageId), blob);
}

export function getImageExtension(deckId: string, imageId: string): string | undefined {
  return extCache.get(cacheKey(deckId, imageId));
}

export function setImageExtension(deckId: string, imageId: string, ext: string): void {
  extCache.set(cacheKey(deckId, imageId), ext);
}

async function readFromIdb(deckId: string, imageId: string): Promise<Blob | undefined> {
  try {
    const img = await db.images.get(imageId);
    if (!img || img.deckId !== deckId) return undefined;
    setCachedBlob(deckId, imageId, img.blob);
    void db.images.put({ ...img, cachedAt: Date.now() });
    return img.blob;
  } catch {
    return undefined;
  }
}

async function evictIdbIfNeeded(): Promise<void> {
  try {
    const count = await db.images.count();
    if (count <= MAX_CACHE_IMAGES) return;
    const excess = count - MAX_CACHE_IMAGES + 20;
    const oldest = await db.images.orderBy("cachedAt").limit(excess).toArray();
    await db.images.bulkDelete(oldest.map((i) => i.id));
  } catch {
    // ignore quota / index errors on legacy rows without cachedAt
  }
}

async function writeToIdb(
  deckId: string,
  imageId: string,
  blob: Blob,
  mimeType: string
): Promise<void> {
  try {
    await db.images.put({ id: imageId, deckId, blob, mimeType, cachedAt: Date.now() });
    await evictIdbIfNeeded();
  } catch {
    // ignore quota errors
  }
}

async function fetchWithRetry(
  repo: IRepository,
  deckId: string,
  imageId: string
): Promise<Blob | undefined> {
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    try {
      const img = await repo.getImage(imageId, deckId);
      if (img) return img.blob;
      return undefined;
    } catch {
      if (attempt < RETRY_DELAYS.length) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
      }
    }
  }
  return undefined;
}

export async function getOrFetchImage(
  repo: IRepository,
  deckId: string,
  imageId: string
): Promise<Blob | undefined> {
  const key = cacheKey(deckId, imageId);

  const cached = blobCache.get(key);
  if (cached) return cached;

  const pending = inflight.get(key);
  if (pending) return pending;

  const promise = (async () => {
    const fromIdb = await readFromIdb(deckId, imageId);
    if (fromIdb) return fromIdb;

    const blob = await fetchWithRetry(repo, deckId, imageId);
    if (blob) {
      setCachedBlob(deckId, imageId, blob);
      void writeToIdb(deckId, imageId, blob, blob.type || "application/octet-stream");
    }
    return blob;
  })();

  inflight.set(key, promise);
  try {
    return await promise;
  } finally {
    inflight.delete(key);
  }
}

export interface PrefetchOptions {
  startIndex?: number;
}

function collectPrefetchKeys(cards: Flashcard[], startIndex: number): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  const addCard = (card: Flashcard | undefined) => {
    if (!card) return;
    for (const id of [...card.front.imageIds, ...card.back.imageIds]) {
      const key = cacheKey(card.deckId, id);
      if (!seen.has(key) && !blobCache.has(key)) {
        seen.add(key);
        ordered.push(key);
      }
    }
  };

  addCard(cards[startIndex]);
  addCard(cards[startIndex + 1]);
  addCard(cards[startIndex + 2]);

  for (let i = 0; i < cards.length; i++) {
    if (i !== startIndex && i !== startIndex + 1 && i !== startIndex + 2) {
      addCard(cards[i]);
    }
  }

  return ordered;
}

const prefetchQueue: Array<() => Promise<void>> = [];
let prefetchRunning = 0;

function drainPrefetchQueue(): void {
  while (prefetchRunning < PREFETCH_CONCURRENCY && prefetchQueue.length > 0) {
    const task = prefetchQueue.shift()!;
    prefetchRunning++;
    task().finally(() => {
      prefetchRunning--;
      drainPrefetchQueue();
    });
  }
}

function enqueuePrefetch(task: () => Promise<void>): void {
  prefetchQueue.push(task);
  drainPrefetchQueue();
}

export function prefetchImages(
  repo: IRepository,
  cards: Flashcard[],
  options: PrefetchOptions = {}
): void {
  const startIndex = options.startIndex ?? 0;
  const keys = collectPrefetchKeys(cards, startIndex);

  for (const key of keys) {
    const { deckId, imageId } = parseCacheKey(key);
    enqueuePrefetch(() => getOrFetchImage(repo, deckId, imageId).then(() => {}));
  }
}

export async function warmRecentImagesFromIdb(limit = 50): Promise<void> {
  try {
    const images = await db.images.orderBy("cachedAt").reverse().limit(limit).toArray();
    for (const img of images) {
      setCachedBlob(img.deckId, img.id, img.blob);
    }
  } catch {
    // cachedAt index may be empty on first run
  }
}
