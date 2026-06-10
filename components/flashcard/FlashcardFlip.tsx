"use client";

import { motion, useMotionValue, type PanInfo } from "framer-motion";
import type { CardSide } from "@/lib/types";
import { CardImages } from "./CardImages";

interface FlashcardFlipProps {
  deckId: string;
  front: CardSide;
  back: CardSide;
  flipped: boolean;
  onFlip: () => void;
  color?: string;
}

export function FlashcardFlip({ deckId, front, back, flipped, onFlip, color }: FlashcardFlipProps) {
  const x = useMotionValue(0);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 60 || Math.abs(info.velocity.x) > 300) {
      onFlip();
    }
    x.set(0);
  };

  return (
    <div className="flip-card w-full max-w-lg mx-auto">
      <motion.div
        style={{ x }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.3}
        onDragEnd={handleDragEnd}
      >
        <motion.div
          className="flip-card-inner relative min-h-[320px] md:min-h-[400px] cursor-pointer"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          style={{ transformStyle: "preserve-3d" }}
          onClick={onFlip}
          whileTap={{ scale: 0.98 }}
        >
          <div
            className="flip-card-front absolute inset-0 flex flex-col rounded-3xl border-4 border-primary/20 p-6 card-shadow-lg"
            style={{ backgroundColor: color ?? "#dcfce7" }}
          >
            <CardContent deckId={deckId} label="Question" side={front} hint="Tap to reveal answer" />
          </div>
          <div
            className="flip-card-back absolute inset-0 flex flex-col rounded-3xl border-4 border-primary/30 p-6 card-shadow-lg"
            style={{ backgroundColor: color ?? "#bbf7d0" }}
          >
            <CardContent deckId={deckId} label="Answer" side={back} hint="Tap to flip back" />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function CardContent({
  deckId,
  label,
  side,
  hint,
}: {
  deckId: string;
  label: string;
  side: CardSide;
  hint: string;
}) {
  return (
    <>
      <span className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
        {label}
      </span>
      <div className="flex-1 overflow-y-auto">
        <p className="whitespace-pre-wrap text-lg font-medium text-text">{side.text || "—"}</p>
        <CardImages imageIds={side.imageIds} deckId={deckId} className="mt-4" />
      </div>
      <p className="mt-4 text-center text-sm text-text-muted">{hint} — swipe or tap</p>
    </>
  );
}
