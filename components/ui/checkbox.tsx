import { useId, type ComponentProps, type ReactNode } from "react";
import { ErrorIcon } from "@/components/ui/text-field";

type CheckboxProps = Omit<ComponentProps<"input">, "type" | "id"> & {
  label: ReactNode;
  hint?: string;
  error?: string;
};

/**
 * Labelled checkbox. The whole label is the click target (at least 44 px tall);
 * hint and error are linked with aria-describedby, and an error sets aria-invalid.
 */
export function Checkbox({ label, hint, error, className = "", ...props }: CheckboxProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex min-h-11 items-start gap-3">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="px-frame field-check mt-0.5"
          {...props}
        />
        <label htmlFor={id} className="cursor-pointer pt-0.5">
          {label}
          {props.required ? <span className="text-wood-700"> (required)</span> : null}
        </label>
      </div>
      {hint ? (
        <p id={hintId} className="pl-10 text-base text-wood-700">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-start gap-2 pl-10 text-base font-bold text-wine-700">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
