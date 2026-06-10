"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPromptBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    const wasDismissed = localStorage.getItem("pwa-install-dismissed");
    if (wasDismissed) setDismissed(true);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    setDeferredPrompt(null);
  };

  const dismiss = () => {
    setDismissed(true);
    localStorage.setItem("pwa-install-dismissed", "1");
  };

  if (!deferredPrompt || dismissed) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 rounded-2xl bg-primary p-4 text-white card-shadow-lg md:bottom-4 md:left-auto md:right-4 md:max-w-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold">📱 Install Reviser</p>
          <p className="text-sm opacity-90">Quick access from your home screen!</p>
        </div>
        <button onClick={dismiss} aria-label="Dismiss">
          <X className="h-5 w-5" />
        </button>
      </div>
      <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={install}>
        <Download className="h-4 w-4" /> Install App
      </Button>
    </div>
  );
}
