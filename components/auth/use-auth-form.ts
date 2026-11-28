"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import type { z } from "zod";
import { fieldErrorsOf, type FieldErrors } from "@/lib/auth/schemas";

type FormState = { fieldErrors?: FieldErrors };
type Action<S extends FormState> = (prev: S, form: FormData) => Promise<S>;

/** The state before the first submit; one shared object, so "no answer yet" is an identity check. */
const EMPTY: FormState = {};

/**
 * Wires a form to its Server Action and its zod schema.
 *
 * - On submit the schema runs in the browser first: invalid input never
 *   leaves the page, errors appear under the fields and focus moves to the
 *   first invalid one.
 * - Valid input goes to the Server Action, which validates again (the real
 *   check). Its answer replaces the browser's errors; a form-level error or
 *   notice is shown in a message that receives focus.
 * - Without JavaScript the form still posts to the action and the page
 *   shows the same errors.
 */
export function useAuthForm<S extends FormState>(action: Action<S>, schema: z.ZodType) {
  const [state, formAction, pending] = useActionState(
    action as unknown as (prev: Awaited<S>, form: FormData) => Promise<Awaited<S>>,
    EMPTY as Awaited<S>,
  );
  // Browser-side errors belong to the server answer they were found after;
  // a newer answer from the server replaces them.
  const [client, setClient] = useState<{ after: FormState; errors: FieldErrors } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);

  const errors: FieldErrors = client && client.after === state ? client.errors : (state.fieldErrors ?? {});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const result = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (result.success) {
      setClient(null);
      return;
    }
    event.preventDefault();
    const found = fieldErrorsOf(result.error);
    setClient({ after: state, errors: found });
    const first = Object.keys(found)[0];
    const named = first ? form.elements.namedItem(first) : null;
    // a radio group comes back as a RadioNodeList: focus its first radio
    const field = named instanceof RadioNodeList ? named[0] : named;
    // after React has rendered the error, so it is announced with the field
    if (field instanceof HTMLElement) requestAnimationFrame(() => field.focus());
  }

  // A new answer from the server: move focus to its message, or to the first invalid field.
  useEffect(() => {
    if (state === EMPTY) return;
    if (messageRef.current) messageRef.current.focus();
    else formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input')?.focus();
  }, [state]);

  return { state, errors, pending, formAction, onSubmit, formRef, messageRef };
}
