"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { useRepositoryOptional } from "@/lib/repository/context";
import { FirebaseRepository } from "@/lib/repository/firebase-repository";
import {
  shouldOfferMigration,
  migrateLocalToFirebase,
  dismissMigration,
} from "@/lib/migration/local-to-firebase";
import { Button } from "@/components/ui/Button";
import { Upload, X } from "lucide-react";

export function MigrationBanner() {
  const { uid } = useAuth();
  const repo = useRepositoryOptional();
  const [show, setShow] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!repo || !(repo instanceof FirebaseRepository) || !uid) return;
    shouldOfferMigration(repo).then(setShow);
  }, [repo, uid]);

  const handleMigrate = async () => {
    if (!repo || !(repo instanceof FirebaseRepository) || !uid) return;
    setMigrating(true);
    try {
      const stats = await migrateLocalToFirebase(repo, uid);
      setResult(
        `Imported ${stats.decks} decks, ${stats.cards} cards, ${stats.sessions} sessions.`
      );
      setShow(false);
      window.location.reload();
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Migration failed");
    } finally {
      setMigrating(false);
    }
  };

  const handleDismiss = () => {
    dismissMigration();
    setShow(false);
  };

  if (!show && !result) return null;

  return (
    <div className="rounded-2xl border-2 border-primary/30 bg-surface p-4 card-shadow">
      {show ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-text">Import local data to cloud?</p>
            <p className="text-sm text-text-muted">
              Found flashcards saved on this device. Import them to Firebase?
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleMigrate} disabled={migrating}>
              <Upload className="h-4 w-4" />
              {migrating ? "Importing..." : "Import"}
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDismiss}>
              <X className="h-4 w-4" /> Dismiss
            </Button>
          </div>
        </div>
      ) : (
        result && <p className="text-sm text-text-muted">{result}</p>
      )}
    </div>
  );
}
