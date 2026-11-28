"use client";

import { useEffect, useState } from "react";

const QUESTION = "You have unsaved changes. Leave without saving them?";

/**
 * Tracks whether a content form has edits that are not saved yet, and while it
 * does, asks before the page is left: closing or reloading the tab
 * (beforeunload), following a link, or switching market (a GET form).
 *
 * "Saved" is the server's answer with a notice; an answer with errors keeps
 * the form dirty, because nothing was stored.
 */
export function useUnsavedChanges(state: { notice?: string }) {
  // the server answer that was current when the person last typed
  const [editedDuring, setEditedDuring] = useState<object | null>(null);
  const dirty = editedDuring !== null && !(state !== editedDuring && state.notice);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm(QUESTION)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (form.method.toLowerCase() !== "get") return; // the content form's own save is fine
      if (!window.confirm(QUESTION)) e.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [dirty]);

  return { dirty, onInput: () => setEditedDuring(state) };
}

/** Shown next to Save while there are edits to save. */
export function UnsavedNote({ dirty }: { dirty: boolean }) {
  return (
    <p role="status" className="min-h-6 font-bold text-wood-700">
      {dirty ? "Unsaved changes" : ""}
    </p>
  );
}
