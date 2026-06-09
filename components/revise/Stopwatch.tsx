"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

interface StopwatchProps {
  running: boolean;
  onToggle?: () => void;
  elapsedMs: number;
}

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
}

export function Stopwatch({ running, onToggle, elapsedMs }: StopwatchProps) {
  const [display, setDisplay] = useState(elapsedMs);

  useEffect(() => {
    setDisplay(elapsedMs);
  }, [elapsedMs]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setDisplay((d) => d + 1000), 1000);
    return () => clearInterval(interval);
  }, [running]);

  return (
    <div className="flex items-center gap-2 rounded-2xl bg-surface px-4 py-2 font-mono text-lg font-bold text-text">
      <span>⏱️ {formatTime(display)}</span>
      {onToggle && (
        <button
          onClick={onToggle}
          className="rounded-full p-1 hover:bg-surface-hover"
          aria-label={running ? "Pause" : "Resume"}
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

export function useStopwatch() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [accumulated, setAccumulated] = useState(0);
  const [running, setRunning] = useState(false);

  const start = () => {
    if (!startedAt) setStartedAt(Date.now());
    setRunning(true);
    setPausedAt(null);
  };

  const pause = () => {
    if (running && startedAt) {
      setAccumulated((a) => a + Date.now() - (pausedAt ?? startedAt));
      setPausedAt(Date.now());
    }
    setRunning(false);
  };

  const toggle = () => (running ? pause() : start());

  const getElapsed = (): number => {
    if (!startedAt) return accumulated;
    if (!running) return accumulated;
    return accumulated + Date.now() - (pausedAt ?? startedAt);
  };

  const reset = () => {
    setStartedAt(null);
    setPausedAt(null);
    setAccumulated(0);
    setRunning(false);
  };

  return { running, start, pause, toggle, getElapsed, reset };
}
