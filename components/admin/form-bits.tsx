"use client";

import type { ReactNode, RefObject } from "react";
import { Button } from "@/components/ui/button";

/** The answer to a save: an error (role=alert) or "Saved" (role=status). Takes focus when it appears. */
export function FormMessage({
  error,
  notice,
  messageRef,
}: {
  error?: string;
  notice?: string;
  messageRef: RefObject<HTMLDivElement | null>;
}) {
  if (!error && !notice) return null;
  return (
    <div
      ref={messageRef}
      tabIndex={-1}
      role={error ? "alert" : "status"}
      className={`px-frame m-1 p-4 ${error ? "bg-snow-50 font-bold text-wine-700 [--frame:var(--wine-500)]" : "bg-snow-200 [--frame:var(--fir-500)]"}`}
    >
      <p>{error ?? notice}</p>
    </div>
  );
}

export function SaveButton({ pending, children = "Save", busy = "Saving…" }: { pending: boolean; children?: ReactNode; busy?: string }) {
  return (
    <div>
      <Button type="submit" disabled={pending} aria-disabled={pending}>
        {pending ? busy : children}
      </Button>
    </div>
  );
}
