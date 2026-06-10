# Reviser

A calming, cartoonish flashcard PWA for **NEET PG** and **INI-CET** preparation.

## Features

- Create decks with color-coding, tags, and NEET subject labels
- Flashcards with question/answer text and optional images
- Spaced repetition revision (Easy: 6 days, Medium: 4 days, Hard: 2 days)
- Stopwatch and session history for progress tracking
- Study streak and due-today dashboard
- Export/import decks as JSON
- **Firebase Firestore** for decks, cards, and sessions
- **Firebase Storage** for flashcard images
- Anonymous auth (no login screen)
- Responsive UI for mobile, tablet, and desktop
- Installable PWA

## Getting Started

```bash
npm install
cp .env.example .env.local   # add your Firebase credentials
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Firebase Setup (one-time)

In the [Firebase Console](https://console.firebase.google.com) for your project:

1. **Authentication** → Sign-in method → enable **Anonymous**
2. **Firestore Database** → Create database
3. **Storage** → Get started
4. Deploy security rules:

```bash
npm install -g firebase-tools
firebase login
npm run firebase:deploy-rules
```

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

## Tech Stack

- Next.js 15 (App Router)
- Tailwind CSS v4
- Firebase (Firestore + Storage + Anonymous Auth)
- Framer Motion
- @ducanh2912/next-pwa
