import { useId, type ComponentProps } from "react";
import { ErrorIcon } from "@/components/ui/text-field";

type TextAreaProps = Omit<ComponentProps<"textarea">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
};

/** Labelled multi-line field: the same frame, hint and error wiring as TextField. */
export function TextArea({ label, hint, error, className = "", rows = 4, ...props }: TextAreaProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="font-pixel text-lg">
        {label}
        {props.required ? <span className="font-sans font-normal text-wood-700"> (required)</span> : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-base text-wood-700">
          {hint}
        </p>
      ) : null}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="field-input px-frame resize-y"
        {...props}
      />
      {error ? (
        <p id={errorId} className="flex items-start gap-2 text-base font-bold text-wine-700">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
