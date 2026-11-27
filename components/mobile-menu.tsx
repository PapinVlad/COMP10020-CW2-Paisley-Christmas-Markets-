"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * Disclosure menu for small screens (hidden from lg up).
 * - The button says what it does and carries aria-expanded / aria-controls.
 * - Escape closes the menu and puts focus back on the button.
 * - Following a link closes it.
 * Not a modal: the page behind stays usable, so there is no focus trap.
 */
export function MobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 items-center gap-2 px-2 font-pixel text-base text-snow-50"
      >
        <MenuIcon open={open} />
        {open ? "Close" : "Menu"}
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className="absolute inset-x-0 top-full z-40 border-t-4 border-wood-900 bg-night-800 px-4 pt-4 pb-6 shadow-[0_12px_24px_-8px_color-mix(in_srgb,var(--night-950)_60%,transparent)]"
      >
        {children}
      </div>
    </div>
  );
}

/** 8×8 pixel icon: three bars, or a cross when open. */
function MenuIcon({ open }: { open: boolean }) {
  const rows = open
    ? ["X......X", ".X....X.", "..X..X..", "...XX...", "...XX...", "..X..X..", ".X....X.", "X......X"]
    : ["XXXXXXXX", "XXXXXXXX", "........", "XXXXXXXX", "XXXXXXXX", "........", "XXXXXXXX", "XXXXXXXX"];
  return (
    <svg viewBox="0 0 8 8" width={16} height={16} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "X" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} style={{ fill: "var(--gold-200)" }} /> : null,
        ),
      )}
    </svg>
  );
}
