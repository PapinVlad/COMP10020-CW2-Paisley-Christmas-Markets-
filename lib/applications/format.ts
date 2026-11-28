import type { ApplicationStatus } from "@/lib/applications/schema";

/** How each status is told to the trader: a word that stands alone, and what it means for them. */
export const statusText: Record<ApplicationStatus, { label: string; meaning: string }> = {
  pending: { label: "Waiting for a decision", meaning: "The organiser has not decided yet. You can still withdraw it." },
  approved: { label: "Approved", meaning: "The plot is yours. Your stall now appears on the market map." },
  rejected: { label: "Not accepted", meaning: "The organiser did not accept this application." },
  withdrawn: { label: "Withdrawn", meaning: "You withdrew this application." },
};

/** "28 November 2026" in UK time, whatever the server's own time zone. */
export function formatApplicationDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  }).format(new Date(iso));
}
