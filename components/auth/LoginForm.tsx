"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { signInWithEmail } from "@/lib/firebase/auth";
import { Button } from "@/components/ui/Button";
import { GreenOwl, LeafSprite } from "@/components/mascots";

const DEFAULT_EMAIL = "mau@boka.com";

export function LoginForm() {
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Sign in failed. Please try again.";
      if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password")) {
        setError("Invalid email or password.");
      } else if (message.includes("auth/user-not-found")) {
        setError("No account found for this email.");
      } else if (message.includes("Firebase Auth is not available")) {
        setError("Firebase is not configured. Check your .env.local file.");
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl border-2 border-primary/20 bg-surface/60 p-8 card-shadow-lg"
      >
        <div className="mb-6 flex items-center justify-center gap-3">
          <LeafSprite className="h-12 w-12" />
          <GreenOwl className="h-12 w-12" />
        </div>
        <h1 className="text-center text-2xl font-extrabold text-text">Welcome to Reviser</h1>
        <p className="mt-2 text-center text-sm text-text-muted">
          Sign in to access your NEET PG flashcards
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-text">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 text-text focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-text">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-2.5 text-text focus:border-primary focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-hard/20 px-4 py-2 text-sm text-red-800">{error}</p>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-text-muted">
          Your session is saved locally — you won&apos;t need to sign in again.
        </p>
      </motion.div>
    </div>
  );
}
