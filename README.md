# Reviser

A calming, cartoonish flashcard PWA for **NEET PG** and **INI-CET** preparation.

## Features

- Create decks with color-coding, tags, and NEET subject labels
- Flashcards with question/answer text and optional images
- Spaced repetition revision (Easy: 6 days, Medium: 4 days, Hard: 2 days)
- Stopwatch and session history for progress tracking
- Study streak and due-today dashboard
- Export/import decks as JSON
- Offline-first with IndexedDB (Firebase scaffolded for Phase 2 sync)
- Responsive UI for mobile, tablet, and desktop
- Installable PWA

## Getting Started

```bash
npm install
npm run generate-icons   # optional — creates PNG PWA icons
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Firebase (Phase 2)

Copy `.env.example` to `.env.local` and fill in Firebase credentials when ready to enable cloud sync.

## Tech Stack

- Next.js 15 (App Router)
- Tailwind CSS v4
- Dexie.js (IndexedDB)
- Framer Motion
- @ducanh2912/next-pwa
