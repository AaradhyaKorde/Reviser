import Link from "next/link";
import { Button } from "@/components/ui/Button";

interface NotFoundProps {
  title: string;
  message?: string;
  backHref?: string;
  backLabel?: string;
}

export function NotFound({
  title,
  message = "It may have been deleted or the link is incorrect.",
  backHref = "/decks",
  backLabel = "Back to Decks",
}: NotFoundProps) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-xl font-bold text-text">{title}</h1>
      <p className="max-w-md text-text-muted">{message}</p>
      <Link href={backHref}>
        <Button>{backLabel}</Button>
      </Link>
    </div>
  );
}
