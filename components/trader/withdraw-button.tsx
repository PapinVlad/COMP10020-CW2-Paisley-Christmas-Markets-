"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { withdrawApplication } from "@/lib/applications/actions";

/**
 * Withdraw, with a second step in place (no modal): "Withdraw" turns into
 * "Withdraw your application for A3?" with "Yes, withdraw" and "Keep it".
 * Focus moves into the question and back to "Withdraw" if it is kept.
 * Without JavaScript the form posts straight away.
 */
export function WithdrawButton({ id, plotCode }: { id: string; plotCode: string }) {
  const [asking, setAsking] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);

  return (
    <form action={withdrawApplication} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="plot" value={plotCode} />
      {asking ? (
        <div role="group" aria-labelledby={`withdraw-${id}`} className="flex flex-col gap-3">
          <p id={`withdraw-${id}`} className="font-bold">
            Withdraw your application for plot {plotCode}? You can apply again later if the plot is still free.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button ref={confirmRef} type="submit" variant="danger">
              Yes, withdraw
            </Button>
            <button
              type="button"
              className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-wood-700"
              onClick={() => {
                setAsking(false);
                requestAnimationFrame(() => startRef.current?.focus());
              }}
            >
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            ref={startRef}
            type="submit"
            variant="plank"
            onClick={(e) => {
              // With JavaScript: ask first. Without it, this button submits straight away.
              e.preventDefault();
              setAsking(true);
              requestAnimationFrame(() => confirmRef.current?.focus());
            }}
          >
            Withdraw
          </Button>
        </div>
      )}
    </form>
  );
}
