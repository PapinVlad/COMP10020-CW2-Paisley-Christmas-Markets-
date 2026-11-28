import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "@/app/error";
import { MarketMap } from "@/components/market-map";

// Empty and error states (R-SITE-12).

describe("error state", () => {
  it("says what happened in plain words, offers to try again and a way back", () => {
    const reset = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorPage error={Object.assign(new Error("db down: secret detail"), { digest: "abc123" })} reset={reset} />);
    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeTruthy();
    expect(screen.getByText(/It is our fault, not yours/)).toBeTruthy();
    expect(screen.getByText(/abc123/)).toBeTruthy();
    // the technical message is not shown to visitors
    expect(screen.queryByText(/secret detail/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Back to the market" }).getAttribute("href")).toBe("/");
  });
});

describe("empty state", () => {
  it("a market without plots explains that the map is not laid out yet", () => {
    render(<MarketMap marketSlug="new-market" marketId="not-a-uuid" cols={8} rows={6} plots={[]} />);
    expect(screen.getByText(/The map of the market is still being laid out/)).toBeTruthy();
    expect(screen.queryByRole("region", { name: /Market map/ })).toBeNull();
  });
});
