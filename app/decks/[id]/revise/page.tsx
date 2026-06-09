"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { ReviseSession } from "@/components/revise/ReviseSession";

function DeckReviseContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "all" ? "all" : "due";

  return <ReviseSession deckId={id} mode={mode} />;
}

export default function DeckRevisePage() {
  return (
    <Suspense fallback={<p className="animate-pulse text-text-muted p-8">Loading session...</p>}>
      <DeckReviseContent />
    </Suspense>
  );
}
