"use client";

import { useMemo, useState } from "react";
import { FormMessage, SaveButton } from "@/components/admin/form-bits";
import { UnsavedNote, useUnsavedChanges } from "@/components/admin/unsaved";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Checkbox } from "@/components/ui/checkbox";
import { TextArea } from "@/components/ui/text-area";
import { ErrorIcon, TextField } from "@/components/ui/text-field";
import { saveDatesHours, saveFaq, saveMarketTexts, saveTheme, type AdminFormState } from "@/lib/admin/actions";
import { datesHoursSchema, faqFormSchema, marketTextsSchema, themeFormSchema } from "@/lib/admin/schemas";
import { weekdays, type FaqRow, type MarketRow, type OpeningHours } from "@/lib/data/schemas";
import { paletteProblems } from "@/lib/theme/check";
import { palette } from "@/lib/theme/palette";

const paletteName = (token: string) => palette.find((c) => c.token === token)?.name ?? token;

const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-start gap-2 text-base font-bold text-wine-700">
      <ErrorIcon />
      <span>{message}</span>
    </p>
  );
}

// ---------------------------------------------------------------- texts

type Texts = Pick<
  MarketRow,
  "name" | "tagline" | "description" | "hero_title" | "hero_subtitle" | "about" | "venue_name" | "address" | "travel_info" | "accessibility_info"
>;

export function TextsForm({ slug, texts }: { slug: string; texts: Texts }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<AdminFormState>(
    saveMarketTexts.bind(null, slug),
    marketTextsSchema,
  );
  const unsaved = useUnsavedChanges(state);
  const v = { ...texts, ...state.values } as Record<string, string>;
  const field = (name: keyof Texts, label: string, max: number, hint?: string) => (
    <TextField label={label} name={name} maxLength={max} hint={hint} defaultValue={v[name]} error={errors[name]} required={["name", "hero_title", "venue_name", "address"].includes(name)} />
  );
  const area = (name: keyof Texts, label: string, max: number, rows: number, hint?: string) => (
    <TextArea label={label} name={name} maxLength={max} rows={rows} hint={hint} defaultValue={v[name]} error={errors[name]} />
  );

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} onInput={unsaved.onInput} noValidate className="flex max-w-3xl flex-col gap-8">
      <FormMessage error={state.formError} notice={state.notice} messageRef={messageRef} />
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-pixel text-2xl">Name and welcome</legend>
        {field("name", "Market name", 80)}
        {field("tagline", "Tagline", 140, "One line under the name in search results and the footer.")}
        {area("description", "Short description", 400, 3, "Used when the site is shared or found in a search engine.")}
        {field("hero_title", "Welcome heading", 80)}
        {field("hero_subtitle", "Welcome line", 160)}
      </fieldset>
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-pixel text-2xl">About the market</legend>
        {area("about", "About", 2000, 8, "Leave an empty line between paragraphs.")}
      </fieldset>
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-pixel text-2xl">Where and how to get there</legend>
        {field("venue_name", "Venue", 80)}
        {field("address", "Address", 160)}
        {area("travel_info", "Getting here", 1000, 5)}
        {area("accessibility_info", "Accessibility", 1000, 5)}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <SaveButton pending={pending}>Save texts</SaveButton>
        <UnsavedNote dirty={unsaved.dirty} />
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- dates and hours

function RangeRow({
  prefix,
  label,
  range,
  closed,
  error,
}: {
  prefix: string;
  label: string;
  range?: { opens: string; closes: string };
  closed: boolean;
  error?: string;
}) {
  const errorId = `${prefix}-error`;
  const describedBy = error ? errorId : undefined;
  return (
    <fieldset className="flex flex-col gap-2 border-b-2 border-snow-200 pb-4" data-invalid={error ? true : undefined}>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1">
          <span>Opens</span>
          <input type="time" name={`${prefix}_opens`} defaultValue={range?.opens} aria-describedby={describedBy} aria-invalid={error ? true : undefined} className="field-input px-frame w-36" />
        </label>
        <label className="flex flex-col gap-1">
          <span>Closes</span>
          <input type="time" name={`${prefix}_closes`} defaultValue={range?.closes} aria-describedby={describedBy} aria-invalid={error ? true : undefined} className="field-input px-frame w-36" />
        </label>
        <Checkbox name={`${prefix}_closed`} label="Closed" defaultChecked={closed} />
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}

export function HoursForm({ slug, startsOn, endsOn, hours }: { slug: string; startsOn: string; endsOn: string; hours: OpeningHours }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<AdminFormState>(
    saveDatesHours.bind(null, slug),
    datesHoursSchema,
  );
  const unsaved = useUnsavedChanges(state);
  // existing special dates, plus one empty row to add another
  const rows = [...hours.exceptions, null];

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} onInput={unsaved.onInput} noValidate className="flex max-w-3xl flex-col gap-10">
      <FormMessage error={state.formError} notice={state.notice} messageRef={messageRef} />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 font-pixel text-2xl">The season</legend>
        <div className="flex flex-wrap gap-6">
          <TextField label="First day" name="starts_on" type="date" required defaultValue={startsOn} error={errors.starts_on} />
          <TextField label="Last day" name="ends_on" type="date" required defaultValue={endsOn} error={errors.ends_on} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-pixel text-2xl">Every week</legend>
        <p className="text-ink-muted">One opening time per day. Tick Closed for a day the market does not open.</p>
        {weekdays.map((d) => {
          const [range] = hours.weekly[d];
          return <RangeRow key={d} prefix={d} label={DAY_NAMES[d]} range={range} closed={!range} error={errors[d]} />;
        })}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-pixel text-2xl">Special dates</legend>
        <p className="text-ink-muted">
          Days that differ from the weekly hours: a late opening, a closed day. Fill in the empty row to add one; save to get another empty row.
        </p>
        {rows.map((ex, i) => {
          const key = `ex_${i}`;
          const error = errors[key];
          return (
            <fieldset key={key} className="flex flex-col gap-3 border-b-2 border-snow-200 pb-4" data-invalid={error ? true : undefined}>
              <legend className="mb-2 font-bold">{ex ? `Special date ${i + 1}` : "Add a special date"}</legend>
              <div className="flex flex-wrap items-end gap-4">
                <label className="flex flex-col gap-1">
                  <span>Date</span>
                  <input type="date" name={`${key}_date`} defaultValue={ex?.date ?? ""} aria-describedby={error ? `${key}-error` : undefined} className="field-input px-frame w-44" />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Opens</span>
                  <input type="time" name={`${key}_opens`} defaultValue={ex?.hours[0]?.opens} aria-describedby={error ? `${key}-error` : undefined} className="field-input px-frame w-36" />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Closes</span>
                  <input type="time" name={`${key}_closes`} defaultValue={ex?.hours[0]?.closes} aria-describedby={error ? `${key}-error` : undefined} className="field-input px-frame w-36" />
                </label>
                <Checkbox name={`${key}_closed`} label="Closed" defaultChecked={!!ex && ex.hours.length === 0} />
              </div>
              <TextField label="Note for visitors" name={`${key}_note`} maxLength={120} defaultValue={ex?.note ?? ""} hint="Optional, e.g. Late opening for the lights switch-on." />
              {ex ? <Checkbox name={`${key}_remove`} label="Remove this date" /> : null}
              <FieldError id={`${key}-error`} message={error} />
            </fieldset>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <SaveButton pending={pending}>Save dates and hours</SaveButton>
        <UnsavedNote dirty={unsaved.dirty} />
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- FAQ

export function FaqForm({ slug, faq }: { slug: string; faq: FaqRow | null }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<AdminFormState>(
    saveFaq.bind(null, slug, faq?.id ?? null),
    faqFormSchema,
  );
  const unsaved = useUnsavedChanges(state);
  const v = state.values ?? {};
  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} onInput={unsaved.onInput} noValidate className="flex flex-col gap-4">
      <FormMessage error={state.formError} notice={state.notice} messageRef={messageRef} />
      <TextField label="Question" name="question" required maxLength={200} defaultValue={v.question ?? faq?.question} error={errors.question} />
      <TextArea label="Answer" name="answer" required maxLength={1500} rows={4} defaultValue={v.answer ?? faq?.answer} error={errors.answer} />
      <div className="flex flex-wrap items-end gap-6">
        <label className="flex flex-col gap-1.5">
          <span className="font-pixel text-lg">For</span>
          <select name="audience" defaultValue={v.audience ?? faq?.audience ?? "visitor"} className="field-input px-frame w-44">
            <option value="visitor">Visitors</option>
            <option value="trader">Traders</option>
          </select>
        </label>
        <TextField
          label="Order"
          name="sort_order"
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          className="w-32"
          defaultValue={v.sort_order ?? String(faq?.sort_order ?? 10)}
          error={errors.sort_order}
        />
        <Checkbox name="featured" label="Show on the home page" defaultChecked={v.featured ? v.featured === "on" : faq?.featured} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <SaveButton pending={pending}>{faq ? "Save question" : "Add question"}</SaveButton>
        <UnsavedNote dirty={unsaved.dirty} />
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- theme

export function ThemeForm({ slug, overrides }: { slug: string; overrides: Partial<Record<string, string>> }) {
  const { state, errors, pending, formAction, onSubmit, formRef, messageRef } = useAuthForm<AdminFormState>(
    saveTheme.bind(null, slug),
    themeFormSchema,
  );
  const unsaved = useUnsavedChanges(state);
  const [colours, setColours] = useState<Record<string, string>>(() =>
    Object.fromEntries(palette.map((c) => [c.token, overrides[c.token] ?? c.hex])),
  );
  const [reset, setReset] = useState<Record<string, boolean>>({});
  const effective = useMemo(
    () => Object.fromEntries(palette.filter((c) => !reset[c.token] && colours[c.token] !== c.hex).map((c) => [c.token, colours[c.token]])),
    [colours, reset],
  );
  const problems = paletteProblems(effective);

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} onInput={unsaved.onInput} noValidate className="flex max-w-4xl flex-col gap-8">
      <FormMessage error={state.formError} notice={state.notice} messageRef={messageRef} />
      <p className="max-w-prose">
        Every colour on the market&apos;s pages comes from these sixteen. A palette is only saved if every text and button keeps enough contrast to be read (WCAG 2.2 AA).
      </p>
      <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {palette.map((c) => {
          const id = `colour-${c.token}`;
          return (
            <li key={c.token} className="flex items-start gap-4">
              <input
                id={id}
                type="color"
                name={c.token}
                value={reset[c.token] ? c.hex : colours[c.token]}
                onChange={(e) => setColours((x) => ({ ...x, [c.token]: e.target.value }))}
                aria-describedby={`${id}-role`}
                className="px-frame m-1 h-12 w-16 shrink-0 cursor-pointer bg-snow-50 p-0.5"
              />
              <div className="flex flex-col gap-0.5">
                <label htmlFor={id} className="font-bold">
                  {c.name} <span className="font-normal text-ink-muted">{(reset[c.token] ? c.hex : colours[c.token]).toLowerCase()}</span>
                </label>
                <p id={`${id}-role`} className="text-base text-ink-muted">
                  {c.role}
                </p>
                {colours[c.token] !== c.hex ? (
                  <Checkbox
                    name={`${c.token}_reset`}
                    label="Use the default"
                    checked={!!reset[c.token]}
                    onChange={(e) => setReset((r) => ({ ...r, [c.token]: e.target.checked }))}
                  />
                ) : null}
                <FieldError id={`${id}-error`} message={errors[c.token]} />
              </div>
            </li>
          );
        })}
      </ul>
      <div
        role={errors.palette && problems.length ? "alert" : undefined}
        className={`px-frame m-1 p-4 ${problems.length ? "bg-snow-50 [--frame:var(--wine-500)]" : "bg-snow-200 [--frame:var(--fir-500)]"}`}
      >
        {/* Only the one-line verdict is announced as colours change, not the whole list. */}
        <p aria-live="polite" className={problems.length ? "font-bold text-wine-700" : ""}>
          {problems.length === 0
            ? "Every text and button on this palette meets WCAG 2.2 AA contrast."
            : `${problems.length} ${problems.length === 1 ? "pair is" : "pairs are"} too low in contrast. Change a colour before saving:`}
        </p>
        {problems.length === 0 ? null : (
          <>
            <ul className="mt-2 list-disc pl-6">
              {problems.map((p) => (
                <li key={`${p.fg}-${p.bg}`}>
                  {p.use}: {p.ratio.toFixed(1)}:1, needs {p.min}:1 ({paletteName(p.fg)} on {paletteName(p.bg)})
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <SaveButton pending={pending}>Save theme</SaveButton>
        <UnsavedNote dirty={unsaved.dirty} />
      </div>
    </form>
  );
}
