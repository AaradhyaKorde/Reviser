"use client";

import { Search } from "lucide-react";
import { NEET_SUBJECTS, COLOR_PRESETS, type DeckSortOption } from "@/lib/types";

interface DeckFiltersProps {
  search: string;
  onSearchChange: (v: string) => void;
  sort: DeckSortOption;
  onSortChange: (v: DeckSortOption) => void;
  subject: string;
  onSubjectChange: (v: string) => void;
  tag: string;
  onTagChange: (v: string) => void;
  color: string;
  onColorChange: (v: string) => void;
  allTags: string[];
}

export function DeckFilters({
  search,
  onSearchChange,
  sort,
  onSortChange,
  subject,
  onSubjectChange,
  tag,
  onTagChange,
  color,
  onColorChange,
  allTags,
}: DeckFiltersProps) {
  return (
    <div className="space-y-3 rounded-2xl bg-surface/60 p-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search decks..."
          className="w-full rounded-xl border-2 border-primary/20 bg-white py-2.5 pl-10 pr-4 focus:border-primary focus:outline-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as DeckSortOption)}
          className="rounded-xl border-2 border-primary/20 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        >
          <option value="created">Newest</option>
          <option value="name">Name</option>
          <option value="due">Most Due</option>
          <option value="lastStudied">Last Studied</option>
        </select>
        <select
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
          className="rounded-xl border-2 border-primary/20 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        >
          <option value="">All Subjects</option>
          {NEET_SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={tag}
          onChange={(e) => onTagChange(e.target.value)}
          className="rounded-xl border-2 border-primary/20 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        >
          <option value="">All Tags</option>
          {allTags.map((t) => (
            <option key={t} value={t}>
              #{t}
            </option>
          ))}
        </select>
        <select
          value={color}
          onChange={(e) => onColorChange(e.target.value)}
          className="rounded-xl border-2 border-primary/20 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        >
          <option value="">All Colors</option>
          {COLOR_PRESETS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
