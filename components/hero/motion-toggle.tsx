"use client";

import { useEffect, useSyncExternalStore } from "react";

const KEY = "markthalle:motion";
const EVENT = "markthalle:motion-change";

/* The choice lives in localStorage; this tiny store lets React read it safely. */
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // another tab changed it
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
const getSnapshot = () => window.localStorage.getItem(KEY) === "paused";
const getServerSnapshot = () => false; // the static HTML always starts "playing"

/**
 * WCAG 2.2.2 (Pause, Stop, Hide): anything that moves for more than five
 * seconds needs a way to pause it. This sets data-motion="paused" on <html>,
 * which every decorative animation checks, and remembers the choice.
 * (Visitors who ask their system for reduced motion never see movement at all.)
 */
export function MotionToggle({ className = "" }: { className?: string }) {
  const paused = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.dataset.motion = paused ? "paused" : "running";
  }, [paused]);

  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={() => {
        window.localStorage.setItem(KEY, paused ? "running" : "paused");
        window.dispatchEvent(new Event(EVENT));
      }}
      className={`inline-flex min-h-11 items-center gap-2 px-2 font-pixel text-base text-snow-50 underline underline-offset-4 ${className}`}
    >
      {paused ? "Play animations" : "Pause animations"}
    </button>
  );
}
