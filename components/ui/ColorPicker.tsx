"use client";

import { COLOR_PRESETS } from "@/lib/types";
import { Check } from "lucide-react";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLOR_PRESETS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className="relative h-10 w-10 rounded-xl border-2 border-white card-shadow transition-transform hover:scale-110"
          style={{ backgroundColor: color }}
          aria-label={`Select color ${color}`}
        >
          {value === color && (
            <Check className="absolute inset-0 m-auto h-5 w-5 text-text" strokeWidth={3} />
          )}
        </button>
      ))}
    </div>
  );
}
