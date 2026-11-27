import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Jacquard_24, Pixelify_Sans } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

// Three faces, each with one job. All are self-hosted at build time by next/font
// (no requests to Google from visitors' browsers) and licensed under the SIL OFL.

/** Display: pixel blackletter, like the painted signs over German market stalls. Large sizes only. */
const displayFont = Jacquard_24({
  variable: "--font-jacquard",
  weight: "400",
  subsets: ["latin"],
});

/** Headings, labels, buttons: a readable pixel sans. Regular weight only (see globals.css). */
const pixelFont = Pixelify_Sans({
  variable: "--font-pixelify",
  weight: "400",
  subsets: ["latin"],
});

/**
 * Body text: designed for legibility (low vision, small screens, glare).
 * The original Atkinson Hyperlegible rather than "Next": Next.js has its metrics,
 * so it can build a size-matched fallback and the layout does not jump on load.
 */
const bodyFont = Atkinson_Hyperlegible({
  variable: "--font-body",
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: site.name,
    template: `%s · ${site.name}`,
  },
  description: site.description,
};

/**
 * Root layout: only what every page shares (html, body, font, skip link).
 * Headers and footers live one level down:
 * - app/[market]/layout.tsx for a market's public pages
 * - app/(platform)/layout.tsx for shared pages (sign-in, trader, account, admin, legal)
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${displayFont.variable} ${pixelFont.variable} ${bodyFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans text-base">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-gold focus:px-4 focus:py-2 focus:text-night"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
