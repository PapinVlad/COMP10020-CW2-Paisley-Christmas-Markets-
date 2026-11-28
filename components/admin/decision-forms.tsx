"use client";

import { z } from "zod";
import { FormMessage, SaveButton } from "@/components/admin/form-bits";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { TextArea } from "@/components/ui/text-area";
import type { Rival } from "@/lib/admin/server";
import { approveApplication, rejectApplication, type AdminFormState } from "@/lib/admin/actions";

const approveSchema = z.object({ note: z.string().trim().max(500, "Keep the note to 500 characters").optional() });
const rejectSchema = z.object({
  note: z.string().trim().min(1, "Say why, so the trader knows").max(500, "Keep the note to 500 characters"),
});

function ApproveForm({ applicationId, plotCode, rivals }: { applicationId: string; plotCode: string; rivals: Rival[] }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<AdminFormState>(
    approveApplication.bind(null, applicationId),
    approveSchema,
  );
  return (
    <section aria-labelledby="approve-heading" className="flex flex-col gap-4">
      <h2 id="approve-heading" className="font-pixel text-2xl leading-tight">
        Approve
      </h2>
      <p>
        Creates the stall on plot <strong>{plotCode}</strong> and shows it on the public map straight away.
      </p>
      {rivals.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p>
            It also rejects {rivals.length === 1 ? "the other application" : `the other ${rivals.length} applications`} for this plot:
          </p>
          <ul className="list-disc pl-6">
            {rivals.map((r) => (
              <li key={r.id}>{r.businessName}</li>
            ))}
          </ul>
          <p className="text-ink-muted">They see this note: “Another application for this plot was approved.”</p>
        </div>
      ) : null}
      <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormMessage error={state.formError} messageRef={messageRef} />
        <TextArea
          label="Note to the trader"
          name="note"
          rows={3}
          maxLength={500}
          hint="Optional. For example: where to find the organiser on the first day."
          defaultValue={state.values?.note}
          error={errors.note}
        />
        {rivals.length > 0 ? (
          <ConfirmSubmit
            label="Approve and create the stall"
            variant="primary"
            question={`Approve this application and reject ${rivals.length === 1 ? "1 other" : `${rivals.length} others`} for plot ${plotCode}? This cannot be undone.`}
            confirmLabel="Yes, approve"
          />
        ) : (
          <SaveButton pending={pending} busy="Approving…">
            Approve and create the stall
          </SaveButton>
        )}
      </form>
    </section>
  );
}

function RejectForm({ applicationId }: { applicationId: string }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<AdminFormState>(
    rejectApplication.bind(null, applicationId),
    rejectSchema,
  );
  return (
    <section aria-labelledby="reject-heading" className="flex flex-col gap-4">
      <h2 id="reject-heading" className="font-pixel text-2xl leading-tight">
        Reject
      </h2>
      <p>The trader sees your note on My applications. The plot stays free.</p>
      <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormMessage error={state.formError} messageRef={messageRef} />
        <TextArea
          label="Why not?"
          name="note"
          rows={3}
          required
          maxLength={500}
          hint="Be kind and specific. For example: we already have three bakeries this season."
          defaultValue={state.values?.note}
          error={errors.note}
        />
        <div>
          <button type="submit" disabled={pending} aria-disabled={pending} className="btn btn-danger">
            {pending ? "Rejecting…" : "Reject the application"}
          </button>
        </div>
      </form>
    </section>
  );
}

/** Approve (note optional) and reject (note required), side by side from md up. */
export function DecisionForms({ applicationId, plotCode, rivals }: { applicationId: string; plotCode: string; rivals: Rival[] }) {
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <ApproveForm applicationId={applicationId} plotCode={plotCode} rivals={rivals} />
      <RejectForm applicationId={applicationId} />
    </div>
  );
}
