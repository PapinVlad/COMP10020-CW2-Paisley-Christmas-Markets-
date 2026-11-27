import type { ReactNode } from "react";

/**
 * Figures and plot codes inside pixel-face text, set in the body face.
 * In Pixelify Sans a 5 reads as S, B as 8 and C as 0 ("Claim plot 82" for B2),
 * so anything a visitor must read exactly (a date, a time, a plot code, a count)
 * uses Atkinson Hyperlegible, whose slashed zero also tells 0 from O.
 */
export function Num({ children }: { children: ReactNode }) {
  return <span className="font-sans font-bold">{children}</span>;
}

/** Wraps every clock time ("10:00") and plot code ("B2") in a string with <Num>. */
export function withNums(text: string): ReactNode[] {
  return text.split(/(\b\d{1,2}:\d{2}\b|\b[A-Z]\d{1,2}\b|\b\d+\b)/).map((part, i) => (i % 2 ? <Num key={i}>{part}</Num> : part));
}
