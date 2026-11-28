"use client";

import { FormMessage, SaveButton } from "@/components/admin/form-bits";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { TextArea } from "@/components/ui/text-area";
import { APPLICATION_LIMITS, STALL_DESCRIPTION_MAX, stallEditSchema } from "@/lib/applications/schema";
import { saveMyStall, type StallFormState } from "@/lib/applications/stall-actions";

/** The two things a trader can change about their stall: what it says, and what it sells. */
export function MyStallForm({ stallId, description, products }: { stallId: string; description: string; products: string[] }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<StallFormState>(
    saveMyStall.bind(null, stallId),
    stallEditSchema,
  );
  const v = state.values;
  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormMessage error={state.formError} notice={state.notice} messageRef={messageRef} />
      <TextArea
        label="About your stall"
        name="description"
        rows={4}
        maxLength={STALL_DESCRIPTION_MAX}
        hint={`Shown on your stall page and in the map's stall card. Up to ${STALL_DESCRIPTION_MAX} characters.`}
        defaultValue={v?.description ?? description}
        error={errors.description}
      />
      <TextArea
        label="Products"
        name="products"
        required
        rows={5}
        hint={`One per line, up to ${APPLICATION_LIMITS.products}.`}
        defaultValue={v?.products ?? products.join("\n")}
        error={errors.products}
      />
      <SaveButton pending={pending}>Save my stall</SaveButton>
    </form>
  );
}
