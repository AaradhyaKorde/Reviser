"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { NEET_SUBJECTS, COLOR_PRESETS, type Deck, type NeetSubject } from "@/lib/types";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { TagInput } from "@/components/ui/TagInput";
import { Button } from "@/components/ui/Button";
import { useRepository } from "@/lib/repository/context";

interface DeckFormData {
  title: string;
  description: string;
  color: string;
  tags: string[];
  subject: NeetSubject | "";
}

interface DeckFormProps {
  deck?: Deck;
  onSuccess: (deck: Deck) => void;
  onCancel?: () => void;
}

export function DeckForm({ deck, onSuccess, onCancel }: DeckFormProps) {
  const repo = useRepository();
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue } = useForm<DeckFormData>({
    defaultValues: {
      title: deck?.title ?? "",
      description: deck?.description ?? "",
      color: deck?.color ?? COLOR_PRESETS[0],
      tags: deck?.tags ?? [],
      subject: deck?.subject ?? "",
    },
  });

  const color = watch("color");
  const tags = watch("tags");

  useEffect(() => {
    repo.getAllTags().then(setTagSuggestions).catch(() => {});
  }, [repo]);

  const onSubmit = async (data: DeckFormData) => {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: data.title.trim(),
        description: data.description.trim() || undefined,
        color: data.color,
        tags: data.tags,
        subject: data.subject || undefined,
      };
      const result = deck
        ? await repo.updateDeck(deck.id, payload)
        : await repo.createDeck(payload);
      onSuccess(result);
    } catch {
      setError("Failed to save deck. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">Title *</label>
        <input
          {...register("title", { required: true })}
          className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 focus:border-primary focus:outline-none"
          placeholder="e.g. Pharmacology — Antibiotics"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">Description</label>
        <textarea
          {...register("description")}
          rows={3}
          className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 focus:border-primary focus:outline-none resize-none"
          placeholder="What's this deck about?"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">NEET Subject</label>
        <select
          {...register("subject")}
          className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 focus:border-primary focus:outline-none"
        >
          <option value="">None</option>
          {NEET_SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">Color</label>
        <ColorPicker value={color} onChange={(c) => setValue("color", c)} />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-text">Tags</label>
        <TagInput tags={tags} onChange={(t) => setValue("tags", t)} suggestions={tagSuggestions} />
      </div>
      {error && (
        <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : deck ? "Update Deck" : "Create Deck"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
