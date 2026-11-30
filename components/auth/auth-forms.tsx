"use client";

import Link from "next/link";
import { useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TextField } from "@/components/ui/text-field";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/lib/auth/actions";
import { loginPath } from "@/lib/auth/redirect";
import { PASSWORD_MIN, newPasswordSchema, resetRequestSchema, signInSchema, signUpSchema } from "@/lib/auth/schemas";

/* The four account forms. Each is a Server Action form wired through useAuthForm. */

/** A form-level message: an error (role=alert) or a success notice (role=status). Takes focus when it appears. */
function FormMessage({ tone, children, messageRef }: { tone: "error" | "notice"; children: ReactNode; messageRef: RefObject<HTMLDivElement | null> }) {
  return (
    <div
      ref={messageRef}
      tabIndex={-1}
      role={tone === "error" ? "alert" : "status"}
      className={`px-frame m-1 p-4 ${tone === "error" ? "bg-snow-50 text-wine-700 [--frame:var(--wine-500)]" : "bg-snow-200 text-night-950"}`}
    >
      <p className={tone === "error" ? "font-bold" : ""}>{children}</p>
    </div>
  );
}

function PasswordField(props: ComponentProps<typeof TextField>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <TextField {...props} type={visible ? "text" : "password"} spellCheck={false} autoCapitalize="none" />
      <Checkbox label="Show password" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
    </div>
  );
}

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <div>
      <Button type="submit" disabled={pending} aria-disabled={pending}>
        {pending ? busy : idle}
      </Button>
    </div>
  );
}

export const SIGN_IN_FORM_ID = "sign-in-form";

export function SignInForm({ next }: { next: string | null }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm(signIn, signInSchema);
  return (
    <form id={SIGN_IN_FORM_ID} ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {state.formError ? (
        <FormMessage tone="error" messageRef={messageRef}>
          {state.formError}
        </FormMessage>
      ) : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        autoCapitalize="none"
        defaultValue={state.email}
        error={errors.email}
      />
      <div className="flex flex-col gap-1">
        <PasswordField label="Password" name="password" autoComplete="current-password" error={errors.password} />
        <p>
          <Link href="/login/reset" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
            Forgot your password?
          </Link>
        </p>
      </div>
      <Submit pending={pending} idle="Sign in" busy="Signing in…" />
    </form>
  );
}

/** askMarketing: false where a market asks for its own marketing consent on the same page (the plot application). */
export function SignUpForm({ next, askMarketing = true }: { next: string | null; askMarketing?: boolean }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm(signUp, signUpSchema);

  if (state.notice) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage tone="notice" messageRef={messageRef}>
          {state.notice} {next ? "The link brings you straight back to where you were." : ""}
        </FormMessage>
        <p>
          <a href={loginPath(next, "signup")} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
            Wrong address? Start again
          </a>
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {state.formError ? (
        <FormMessage tone="error" messageRef={messageRef}>
          {state.formError}
        </FormMessage>
      ) : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        autoCapitalize="none"
        defaultValue={state.email}
        hint="We use it to sign you in and to tell you about your applications."
        error={errors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN} characters.`}
        error={errors.password}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-pixel text-lg">Your data</legend>
        <Checkbox
          name="privacy"
          required
          defaultChecked={state.ticked?.privacy}
          error={errors.privacy}
          label={
            <>
              I have read the{" "}
              <a href="/privacy" target="_blank" className="underline underline-offset-4 hover:text-wood-700">
                privacy policy (opens in a new tab)
              </a>
            </>
          }
        />
        {askMarketing ? (
          <Checkbox
            name="marketing"
            defaultChecked={state.ticked?.marketing}
            label="Send me news about the market by email (optional)"
            hint="You can change this at any time on the My data page."
          />
        ) : null}
      </fieldset>
      <Submit pending={pending} idle="Create account" busy="Creating your account…" />
    </form>
  );
}

export function ResetRequestForm() {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm(requestPasswordReset, resetRequestSchema);

  if (state.notice) {
    return (
      <FormMessage tone="notice" messageRef={messageRef}>
        {state.notice}
      </FormMessage>
    );
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {state.formError ? (
        <FormMessage tone="error" messageRef={messageRef}>
          {state.formError}
        </FormMessage>
      ) : null}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        autoCapitalize="none"
        defaultValue={state.email}
        hint="The address you signed up with."
        error={errors.email}
      />
      <Submit pending={pending} idle="Send me a link" busy="Sending…" />
    </form>
  );
}

export function NewPasswordForm() {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm(updatePassword, newPasswordSchema);
  const [visible, setVisible] = useState(false);
  const type = visible ? "text" : "password";
  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {state.formError ? (
        <FormMessage tone="error" messageRef={messageRef}>
          {state.formError}
        </FormMessage>
      ) : null}
      <TextField
        label="New password"
        name="password"
        type={type}
        autoComplete="new-password"
        spellCheck={false}
        autoCapitalize="none"
        hint={`At least ${PASSWORD_MIN} characters.`}
        error={errors.password}
      />
      <TextField
        label="Type it again"
        name="confirm"
        type={type}
        autoComplete="new-password"
        spellCheck={false}
        autoCapitalize="none"
        error={errors.confirm}
      />
      <Checkbox label="Show passwords" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
      <Submit pending={pending} idle="Save new password" busy="Saving…" />
    </form>
  );
}
