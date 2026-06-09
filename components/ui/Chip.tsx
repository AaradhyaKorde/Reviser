"use client";

interface ChipProps {
  label: string;
  onRemove?: () => void;
  color?: string;
  size?: "sm" | "md";
}

export function Chip({ label, onRemove, color, size = "sm" }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"
      }`}
      style={{
        backgroundColor: color ? `${color}40` : "rgba(134, 239, 172, 0.4)",
        color: "#14532d",
      }}
    >
      #{label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 rounded-full hover:bg-black/10 px-1"
          aria-label={`Remove ${label}`}
        >
          ×
        </button>
      )}
    </span>
  );
}
