export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <span className="text-6xl">📡</span>
      <h1 className="mt-4 text-2xl font-bold text-text">You&apos;re Offline</h1>
      <p className="mt-2 max-w-sm text-text-muted">
        Reviser works offline! Your decks and flashcards are stored locally. Reopen the app when
        you&apos;re back online for updates.
      </p>
    </div>
  );
}
