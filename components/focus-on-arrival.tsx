"use client";

import { useEffect, useRef, type ComponentProps } from "react";

/**
 * A message that takes focus when the page opens (e.g. "Your application is
 * withdrawn" after a redirect), so keyboard and screen-reader users land on
 * the result instead of the top of the page.
 */
export function FocusOnArrival(props: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return <div ref={ref} tabIndex={-1} {...props} />;
}
