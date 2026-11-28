"use client";

import { useEffect, useState } from "react";
import type { OpeningHours } from "@/lib/data/schemas";
import { openStatus, type OpenStatus as Status } from "@/lib/markets/hours";
import { withNums } from "@/components/ui/num";

type Props = {
  timezone: string;
  startsOn: string;
  endsOn: string;
  openingHours: OpeningHours;
  tone?: "night" | "snow";
};

/**
 * "Open now until 21:00" / "Opens tomorrow at 11:00", computed in the browser
 * from the visitor's clock (pages are static, so the server cannot know "now")
 * and refreshed every minute. Until it runs, the space is kept so nothing jumps.
 */
export function OpenStatus({ timezone, startsOn, endsOn, openingHours, tone = "night" }: Props) {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    const market = { timezone, startsOn, endsOn, openingHours };
    const tick = () => setStatus(openStatus(market, new Date()));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [timezone, startsOn, endsOn, openingHours]);

  const text = tone === "night" ? "text-snow-50" : "text-night-950";
  return (
    <p className={`inline-flex min-h-8 items-center gap-3 font-pixel text-lg ${text}`}>
      {status ? (
        <>
          <span
            aria-hidden="true"
            className={`inline-block size-3 ${status.state === "open" ? "bg-gold-500" : "bg-frost-400"}`}
          />
          <span>{withNums(status.label)}</span>
        </>
      ) : (
        <>
          <span className="opacity-0">Checking opening hours</span>
          {/* without JavaScript the live status never comes: point to the hours instead */}
          <noscript>
            <span>See the opening hours below</span>
          </noscript>
        </>
      )}
    </p>
  );
}
