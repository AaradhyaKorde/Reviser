"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Upload, X } from "lucide-react";
import { COLOR_PRESETS, type Flashcard } from "@/lib/types";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { TagInput } from "@/components/ui/TagInput";
import { Button } from "@/components/ui/Button";
import { useRepository } from "@/lib/repository/context";
import { compressImage, fileToBlobUrl } from "@/lib/compress-image";
import { getOrFetchImage } from "@/lib/image-cache";

interface SideForm {
  text: string;
  imageIds: string[];
}

interface CardFormData {
  front: SideForm;
  back: SideForm;
  color: string;
  tags: string[];
}

interface CardFormProps {
  deckId: string;
  card?: Flashcard;
  onSuccess: (card: Flashcard) => void;
  onCancel?: () => void;
}

export function CardForm({ deckId, card, onSuccess, onCancel }: CardFormProps) {
  const repo = useRepository();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[]>([]);
  const [sessionUploadIds, setSessionUploadIds] = useState<string[]>([]);
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const originalImageIds = useRef(
    new Set([...(card?.front.imageIds ?? []), ...(card?.back.imageIds ?? [])])
  );

  const { register, handleSubmit, watch, setValue } = useForm<CardFormData>({
    defaultValues: {
      front: { text: card?.front.text ?? "", imageIds: card?.front.imageIds ?? [] },
      back: { text: card?.back.text ?? "", imageIds: card?.back.imageIds ?? [] },
      color: card?.color ?? "",
      tags: card?.tags ?? [],
    },
  });

  const color = watch("color");
  const tags = watch("tags");
  const frontImageIds = watch("front.imageIds");
  const backImageIds = watch("back.imageIds");

  useEffect(() => {
    repo.getAllTags().then(setTagSuggestions).catch(() => {});
  }, [repo]);

  useEffect(() => {
    const loadPreviews = async () => {
      const allIds = [...frontImageIds, ...backImageIds];
      const urls: Record<string, string> = {};
      for (const id of allIds) {
        const blob = await getOrFetchImage(repo, deckId, id);
        if (blob) urls[id] = fileToBlobUrl(blob);
      }
      setPreviewUrls(urls);
    };
    loadPreviews();
  }, [frontImageIds, backImageIds, deckId, repo]);

  const handleCancel = async () => {
    for (const id of sessionUploadIds) {
      await repo.deleteImage(id, deckId).catch(() => {});
    }
    onCancel?.();
  };

  const handleImageUpload = async (side: "front" | "back", files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const ids = side === "front" ? [...frontImageIds] : [...backImageIds];
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const compressed = await compressImage(file);
        const saved = await repo.saveImage(deckId, compressed, compressed.type);
        ids.push(saved.id);
        uploaded.push(saved.id);
      }
      setSessionUploadIds((prev) => [...prev, ...uploaded]);
      setValue(`${side}.imageIds`, ids);
    } catch {
      setError("Failed to upload image. Please try again.");
    }
  };

  const removeImage = (side: "front" | "back", imageId: string) => {
    const field = side === "front" ? "front.imageIds" : "back.imageIds";
    const ids = (side === "front" ? frontImageIds : backImageIds).filter((id) => id !== imageId);
    setValue(field, ids);

    if (originalImageIds.current.has(imageId)) {
      setPendingDeleteIds((prev) => [...prev, imageId]);
    } else {
      setSessionUploadIds((prev) => prev.filter((id) => id !== imageId));
      repo.deleteImage(imageId, deckId).catch(() => {});
    }
  };

  const onSubmit = async (data: CardFormData) => {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        deckId,
        front: data.front,
        back: data.back,
        color: data.color || undefined,
        tags: data.tags,
        difficulty: card?.difficulty ?? null,
        nextReviewAt: card?.nextReviewAt ?? null,
        lastReviewedAt: card?.lastReviewedAt ?? null,
        reviewCount: card?.reviewCount ?? 0,
      };
      const result = card
        ? await repo.updateFlashcard(card.id, payload)
        : await repo.createFlashcard(payload);

      for (const id of pendingDeleteIds) {
        await repo.deleteImage(id, deckId).catch(() => {});
      }

      onSuccess(result);
    } catch {
      setError("Failed to save flashcard. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {(["front", "back"] as const).map((side) => (
        <div key={side} className="rounded-2xl bg-surface/60 p-4 space-y-3">
          <h3 className="font-bold text-text capitalize">
            {side === "front" ? "Question (Front)" : "Answer (Back)"}
          </h3>
          <textarea
            {...register(`${side}.text`)}
            rows={4}
            className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 focus:border-primary focus:outline-none resize-none"
            placeholder={side === "front" ? "Enter question..." : "Enter answer..."}
          />
          <input
            ref={side === "front" ? frontInputRef : backInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleImageUpload(side, e.target.files)}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => (side === "front" ? frontInputRef : backInputRef).current?.click()}
          >
            <Upload className="h-4 w-4" /> Add Image
          </Button>
          <div className="flex flex-wrap gap-2">
            {(side === "front" ? frontImageIds : backImageIds).map((id) => (
              <div key={id} className="relative">
                {previewUrls[id] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewUrls[id]} alt="" className="h-20 w-20 rounded-lg object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => removeImage(side, id)}
                  className="absolute -right-1 -top-1 rounded-full bg-hard p-0.5 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">
          Card Color (optional)
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setValue("color", "")}
            className={`rounded-xl px-3 py-1.5 text-sm ${!color ? "bg-primary text-white" : "bg-surface"}`}
          >
            Default
          </button>
          <ColorPicker value={color || COLOR_PRESETS[0]} onChange={(c) => setValue("color", c)} />
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">Tags</label>
        <TagInput tags={tags} onChange={(t) => setValue("tags", t)} suggestions={tagSuggestions} />
      </div>
      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : card ? "Update Card" : "Add Card"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={handleCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
