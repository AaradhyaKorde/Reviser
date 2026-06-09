"use client";

export function LeafSprite({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <ellipse cx="40" cy="55" rx="22" ry="18" fill="#86efac" />
      <ellipse cx="40" cy="50" rx="18" ry="14" fill="#4ade80" />
      <circle cx="32" cy="42" r="5" fill="#14532d" />
      <circle cx="48" cy="42" r="5" fill="#14532d" />
      <circle cx="33" cy="41" r="2" fill="white" />
      <circle cx="49" cy="41" r="2" fill="white" />
      <path d="M36 52 Q40 56 44 52" stroke="#14532d" strokeWidth="2" fill="none" />
      <ellipse cx="28" cy="58" rx="8" ry="5" fill="#bbf7d0" opacity="0.6" />
      <ellipse cx="52" cy="58" rx="8" ry="5" fill="#bbf7d0" opacity="0.6" />
      <path d="M40 20 Q35 35 40 38 Q45 35 40 20" fill="#22c55e" />
      <path d="M40 20 Q30 30 38 36" fill="#16a34a" />
      <path d="M40 20 Q50 30 42 36" fill="#16a34a" />
    </svg>
  );
}

export function GreenOwl({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <ellipse cx="40" cy="48" rx="28" ry="26" fill="#86efac" />
      <ellipse cx="40" cy="45" rx="24" ry="22" fill="#bbf7d0" />
      <circle cx="30" cy="40" r="10" fill="white" />
      <circle cx="50" cy="40" r="10" fill="white" />
      <circle cx="30" cy="40" r="5" fill="#14532d" />
      <circle cx="50" cy="40" r="5" fill="#14532d" />
      <polygon points="40,48 36,54 44,54" fill="#fbbf24" />
      <path d="M20 35 L28 42 L20 48" fill="#16a34a" />
      <path d="M60 35 L52 42 L60 48" fill="#16a34a" />
      <ellipse cx="40" cy="62" rx="12" ry="6" fill="#4ade80" opacity="0.5" />
    </svg>
  );
}

export function SleepyBlob({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <ellipse cx="40" cy="45" rx="30" ry="28" fill="#a7f3d0" />
      <ellipse cx="40" cy="42" rx="26" ry="24" fill="#6ee7b7" />
      <path d="M26 38 Q30 36 34 38" stroke="#14532d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M46 38 Q50 36 54 38" stroke="#14532d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <ellipse cx="40" cy="50" rx="4" ry="2" fill="#14532d" opacity="0.6" />
      <ellipse cx="22" cy="48" rx="6" ry="3" fill="#fca5a5" opacity="0.4" />
      <ellipse cx="58" cy="48" rx="6" ry="3" fill="#fca5a5" opacity="0.4" />
    </svg>
  );
}

export function StudyBuddy({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <rect x="18" y="30" width="44" height="36" rx="8" fill="#dcfce7" stroke="#16a34a" strokeWidth="2" />
      <rect x="24" y="36" width="32" height="4" rx="2" fill="#86efac" />
      <rect x="24" y="44" width="24" height="4" rx="2" fill="#86efac" />
      <rect x="24" y="52" width="28" height="4" rx="2" fill="#86efac" />
      <circle cx="40" cy="22" r="14" fill="#4ade80" />
      <circle cx="35" cy="20" r="3" fill="#14532d" />
      <circle cx="45" cy="20" r="3" fill="#14532d" />
      <path d="M36 26 Q40 29 44 26" stroke="#14532d" strokeWidth="1.5" fill="none" />
    </svg>
  );
}
