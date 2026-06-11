"use client";

import { useEffect, useState } from "react";
import { useRepository } from "@/lib/repository/context";
import { getOrFetchImage } from "@/lib/image-cache";
import { fileToBlobUrl } from "@/lib/compress-image";

interface CardImagesProps {
  imageIds: string[];
  deckId: string;
  className?: string;
}

export function CardImages({ imageIds, deckId, className = "" }: CardImagesProps) {
  const repo = useRepository();
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const loaded: string[] = [];
      for (const id of imageIds) {
        const blob = await getOrFetchImage(repo, deckId, id);
        if (blob) loaded.push(fileToBlobUrl(blob));
      }
      if (!cancelled) setUrls(loaded);
    };
    load();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageIds.join(","), deckId, repo]);

  if (urls.length === 0) return null;

  return (
    <div className={`grid gap-2 ${urls.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${className}`}>
      {urls.map((url, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={url}
          alt=""
          className="max-h-48 w-full rounded-xl object-contain bg-white/50"
        />
      ))}
    </div>
  );
}
