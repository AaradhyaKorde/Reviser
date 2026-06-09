"use client";

import { useState, type KeyboardEvent } from "react";
import { Chip } from "./Chip";
import { TAG_SUGGESTIONS } from "@/lib/types";

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
}

export function TagInput({
  tags,
  onChange,
  suggestions = [],
  placeholder = "Add tag and press Enter",
}: TagInputProps) {
  const [input, setInput] = useState("");

  const allSuggestions = [...new Set([...TAG_SUGGESTIONS, ...suggestions])].filter(
    (s) => !tags.includes(s) && s.toLowerCase().includes(input.toLowerCase())
  );

  const addTag = (tag: string) => {
    const normalized = tag.trim().toLowerCase().replace(/^#/, "");
    if (normalized && !tags.includes(normalized)) {
      onChange([...tags, normalized]);
    }
    setInput("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag(input);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <Chip key={tag} label={tag} onRemove={() => onChange(tags.filter((t) => t !== tag))} />
        ))}
      </div>
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 text-text placeholder:text-text-muted/50 focus:border-primary focus:outline-none"
      />
      {input && allSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {allSuggestions.slice(0, 6).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addTag(s)}
              className="rounded-full bg-surface px-2.5 py-1 text-xs text-text-muted hover:bg-surface-hover"
            >
              #{s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
