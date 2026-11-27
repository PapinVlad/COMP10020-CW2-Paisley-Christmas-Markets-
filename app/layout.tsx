import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

// Readable body font (placeholder). The pixel heading font is chosen in Iteration 1.
const bodyFont = Geist({
  variable: "--font-body",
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
    <html lang="en-GB" className={`${bodyFont.variable} h-full antialiased`}>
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
