"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";

type Props = {
  /** The first button, e.g. "Delete". */
  label: string;
  /** The question shown in place, e.g. "Delete this question?" */
  question: ReactNode;
  /** The confirming button, e.g. "Yes, delete". */
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ButtonVariant;
};

/**
 * A submit button that asks first, in place (no modal). Put it inside a <form>.
 * Focus moves to the confirming button, and back to the first one on "Keep it".
 * Without JavaScript the first button submits straight away.
 */
export function ConfirmSubmit({ label, question, confirmLabel, cancelLabel = "Keep it", variant = "plank" }: Props) {
  const [asking, setAsking] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);

  if (asking) {
    return (
      <div role="group" aria-label={label} className="flex flex-col gap-3">
        <p className="font-bold">{question}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button ref={confirmRef} type="submit" variant="danger">
            {confirmLabel}
          </Button>
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-wood-700"
            onClick={() => {
              setAsking(false);
              requestAnimationFrame(() => startRef.current?.focus());
            }}
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <Button
        ref={startRef}
        type="submit"
        variant={variant}
        onClick={(e) => {
          e.preventDefault();
          setAsking(true);
          requestAnimationFrame(() => confirmRef.current?.focus());
        }}
      >
        {label}
      </Button>
    </div>
  );
}
