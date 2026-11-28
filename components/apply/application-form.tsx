"use client";

import { useId, type ReactNode } from "react";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TextArea } from "@/components/ui/text-area";
import { withNums } from "@/components/ui/num";
import { ErrorIcon, TextField } from "@/components/ui/text-field";
import { submitApplication, type ApplicationFormState } from "@/lib/applications/actions";
import { APPLICATION_LIMITS, applicationSchema } from "@/lib/applications/schema";
import { categoryStyle, stallCategories } from "@/lib/theme/categories";

type Props = {
  marketSlug: string;
  marketName: string;
  plotCode: string;
  /** The account's email, to start the contact email with. */
  accountEmail: string | null;
};

/** 8×8 pixel tick, shown (by CSS) only on the chosen sign, so "chosen" is a shape, not just a colour. */
function ChosenTick() {
  return (
    <svg viewBox="0 0 8 8" width={14} height={14} shapeRendering="crispEdges" aria-hidden="true" className="choice-tick shrink-0">
      <path fill="currentColor" d="M6 1h2v1H6zM5 2h2v1H5zM0 3h1v1H0zM4 3h2v1H4zM0 4h2v1H0zM3 4h2v1H3zM1 5h3v1H1zM2 6h1v1H2z" />
    </svg>
  );
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="mb-4 font-pixel text-2xl leading-tight">{legend}</legend>
      {children}
    </fieldset>
  );
}

/** The application for one plot: business, contact, consents. A Server Action form (works without JavaScript). */
export function ApplicationForm({ marketSlug, marketName, plotCode, accountEmail }: Props) {
  const action = submitApplication.bind(null, marketSlug, plotCode);
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<ApplicationFormState>(
    action,
    applicationSchema,
  );
  const v = state.values ?? {};
  const categoryErrorId = useId();

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-10">
      {state.formError ? (
        <div
          ref={messageRef}
          tabIndex={-1}
          role="alert"
          className="px-frame m-1 bg-snow-50 p-4 font-bold text-wine-700 [--frame:var(--wine-500)]"
        >
          <p>{state.formError}</p>
        </div>
      ) : null}

      <Group legend="Your business">
        <TextField
          label="Business name"
          name="business_name"
          required
          autoComplete="organization"
          maxLength={APPLICATION_LIMITS.name}
          hint="As it should appear on your stall sign."
          defaultValue={v.business_name}
          error={errors.business_name}
        />

        <fieldset
          className="flex flex-col gap-2"
          aria-describedby={errors.category ? categoryErrorId : undefined}
          data-invalid={errors.category ? true : undefined}
        >
          <legend className="mb-1.5 font-pixel text-lg">
            What will you sell?<span className="font-sans text-wood-700"> (required)</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {stallCategories.map((c) => (
              <label key={c} className="btn chip-radio choice-chip cursor-pointer">
                <input
                  type="radio"
                  name="category"
                  value={c}
                  defaultChecked={v.category === c}
                  aria-describedby={errors.category ? categoryErrorId : undefined}
                  className="sr-only"
                />
                <ChosenTick />
                {categoryStyle[c].label}
              </label>
            ))}
          </div>
          {errors.category ? (
            <p id={categoryErrorId} className="flex items-start gap-2 text-base font-bold text-wine-700">
              <ErrorIcon />
              <span>{errors.category}</span>
            </p>
          ) : null}
        </fieldset>

        <TextArea
          label="Products"
          name="products"
          required
          rows={5}
          hint={`One per line, up to ${APPLICATION_LIMITS.products}. For example: Stollen, then Lebkuchen on the next line.`}
          defaultValue={v.products}
          error={errors.products}
        />
        <TextArea
          label="About your stall"
          name="description"
          rows={4}
          maxLength={APPLICATION_LIMITS.description}
          hint="Optional. What makes it special, where you make it, anything the organiser should know."
          defaultValue={v.description}
          error={errors.description}
        />
      </Group>

      <Group legend="How we reach you">
        <TextField
          label="Your name"
          name="contact_name"
          required
          autoComplete="name"
          maxLength={APPLICATION_LIMITS.name}
          defaultValue={v.contact_name}
          error={errors.contact_name}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          autoCapitalize="none"
          hint="The organiser replies here."
          defaultValue={v.email ?? accountEmail ?? undefined}
          error={errors.email}
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          hint="For questions about your stall on market days."
          defaultValue={v.phone}
          error={errors.phone}
        />
      </Group>

      <Group legend="Your data">
        <Checkbox
          name="privacy"
          required
          defaultChecked={v.privacy === "on"}
          error={errors.privacy}
          label={
            <>
              I agree that {marketName} uses these details to process my application, as described in the{" "}
              <a href="/privacy" target="_blank" className="underline underline-offset-4 hover:text-wood-700">
                privacy policy (opens in a new tab)
              </a>
            </>
          }
        />
        <Checkbox
          name="marketing"
          defaultChecked={v.marketing === "on"}
          label={`Send me news from ${marketName} by email (optional)`}
          hint="You can change this at any time on the My data page."
        />
      </Group>

      <div>
        <Button type="submit" disabled={pending} aria-disabled={pending}>
          {pending ? "Sending your application…" : withNums(`Send application for plot ${plotCode}`)}
        </Button>
      </div>
    </form>
  );
}
