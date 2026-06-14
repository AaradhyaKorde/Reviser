"use client";

import { useEffect, useRef, useState } from "react";
import { useRepository } from "@/lib/repository/context";
import { getOrFetchImage } from "@/lib/image-cache";
import { fileToBlobUrl } from "@/lib/compress-image";

interface CardImagesProps {
  imageIds: string[];
  deckId: string;
  className?: string;
  active?: boolean;
}

type SlotStatus = "loading" | "ready" | "error";

interface Slot {
  id: string;
  url?: string;
  status: SlotStatus;
}

export function CardImages({
  imageIds,
  deckId,
  className = "",
  active = true,
}: CardImagesProps) {
  const repo = useRepository();
  const [slots, setSlots] = useState<Slot[]>([]);
  const urlsRef = useRef<string[]>([]);
  const imageIdsKey = imageIds.join(",");

  useEffect(() => {
    const revokeUrls = () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    };

    if (!active || imageIds.length === 0) {
      revokeUrls();
      setSlots([]);
      return;
    }

    let cancelled = false;
    revokeUrls();
    setSlots(imageIds.map((id) => ({ id, status: "loading" })));

    for (const id of imageIds) {
      getOrFetchImage(repo, deckId, id)
        .then((blob) => {
          if (cancelled) return;
          if (blob) {
            const url = fileToBlobUrl(blob);
            urlsRef.current.push(url);
            setSlots((prev) =>
              prev.map((s) => (s.id === id ? { ...s, url, status: "ready" } : s))
            );
          } else {
            setSlots((prev) =>
              prev.map((s) => (s.id === id ? { ...s, status: "error" } : s))
            );
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSlots((prev) =>
              prev.map((s) => (s.id === id ? { ...s, status: "error" } : s))
            );
          }
        });
    }

    return () => {
      cancelled = true;
      revokeUrls();
    };
  }, [imageIdsKey, deckId, repo, active, imageIds]);

  if (!active || slots.length === 0) return null;

  const hasVisible = slots.some((s) => s.status !== "error");
  if (!hasVisible && slots.every((s) => s.status === "error")) return null;

  return (
    <div
      className={`grid gap-2 ${slots.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${className}`}
    >
      {slots.map((slot) => {
        if (slot.status === "ready" && slot.url) {
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={slot.id}
              src={slot.url}
              alt=""
              className="max-h-48 w-full rounded-xl object-contain bg-white/50"
            />
          );
        }
        if (slot.status === "loading") {
          return (
            <div
              key={slot.id}
              className="max-h-48 min-h-24 w-full animate-pulse rounded-xl bg-white/40"
              aria-hidden
            />
          );
        }
        return (
          <div
            key={slot.id}
            className="flex max-h-48 min-h-16 w-full items-center justify-center rounded-xl bg-white/30 text-xs text-text-muted"
          >
            Image unavailable
          </div>
        );
      })}
    </div>
  );
}
