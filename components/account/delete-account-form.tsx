"use client";

import { z } from "zod";
import { FormMessage } from "@/components/admin/form-bits";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { TextField } from "@/components/ui/text-field";
import { deleteAccount, type DeleteState } from "@/lib/account/actions";

const schema = z.object({ confirm_email: z.string().trim().min(1, "Type your email address to confirm") });

/** Delete the account: the person types their own email address, then presses the red button. */
export function DeleteAccountForm() {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<DeleteState>(deleteAccount, schema);
  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-4">
      <FormMessage error={state.formError} messageRef={messageRef} />
      <TextField
        label="Type your email address to confirm"
        name="confirm_email"
        type="email"
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="none"
        error={errors.confirm_email}
      />
      <div>
        <button type="submit" disabled={pending} aria-disabled={pending} className="btn btn-danger">
          {pending ? "Deleting your account…" : "Delete my account and data"}
        </button>
      </div>
    </form>
  );
}
