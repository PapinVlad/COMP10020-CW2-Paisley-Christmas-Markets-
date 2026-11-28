import type { Metadata, Viewport } from "next";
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

/**
 * The phone's status bar and browser chrome take the header's night blue
 * (one value: the site has a single colour scheme). Market pages override it
 * with their own theme's night blue (app/[market]/layout.tsx).
 * No maximum-scale or user-scalable: zooming is never disabled; inputs are
 * 16px or larger instead, so iOS has no reason to zoom into them.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e2f57",
};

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
/** Reads the Pause animations choice (components/hero/motion-toggle.tsx) and applies it at once. */
const MOTION_SCRIPT = `try{if(localStorage.getItem("markthalle:motion")==="paused")document.documentElement.dataset.motion="paused"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${displayFont.variable} ${pixelFont.variable} ${bodyFont.variable} h-full antialiased`}
      // the script below sets data-motion before React loads, so React must not complain about it
      suppressHydrationWarning
    >
      <head>
        {/* WCAG 2.2.2: a visitor who paused animations stays paused on every page, from the first frame. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-gold focus:px-4 focus:py-2 focus:text-night"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
