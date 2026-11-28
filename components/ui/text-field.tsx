import { useId, type ComponentProps } from "react";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
};

/**
 * Labelled text input. Hint and error are linked with aria-describedby,
 * and an error sets aria-invalid so screen readers announce it.
 */
export function TextField({ label, hint, error, id, className = "", ...props }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="font-pixel text-lg">
        {label}
        {props.required ? (
          <span className="font-sans font-normal text-wood-700"> (required)</span>
        ) : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-base text-wood-700">
          {hint}
        </p>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="field-input px-frame"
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

/** 8×8 pixel warning sign, drawn in the palette. */
export function ErrorIcon() {
  const rows = ["...KK...", "..KRRK..", "..KSSK..", ".KRSSRK.", ".KRSSRK.", "KRRRRRRK", "KRRSSRRK", "KKKKKKKK"];
  const fill: Record<string, string> = { K: "var(--wine-700)", R: "var(--wine-500)", S: "var(--snow-50)" };
  return (
    <svg viewBox="0 0 8 8" width={16} height={16} shapeRendering="crispEdges" aria-hidden="true" className="mt-1 shrink-0">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} style={{ fill: fill[c] }} />,
        ),
      )}
    </svg>
  );
}
