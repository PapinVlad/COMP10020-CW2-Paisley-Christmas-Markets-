import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NavList } from "@/components/nav-list";

const items = [
  { href: "/", label: "Map" },
  { href: "/stalls", label: "Stalls" },
];

describe("NavList", () => {
  it("marks only the current page with aria-current", () => {
    render(<NavList items={items} label="Main" pathname="/stalls" />);

    expect(screen.getByRole("link", { name: "Stalls" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Map" }).hasAttribute("aria-current")).toBe(false);
  });

  it("marks nothing while the path is unknown (static shell)", () => {
    render(<NavList items={items} label="Main" pathname={null} />);

    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.querySelector("[aria-current]")).toBeNull();
  });
});
