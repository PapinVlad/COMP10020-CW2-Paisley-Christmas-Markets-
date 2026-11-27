import { Container } from "@/components/site-chrome";

/**
 * Inner market pages (stalls, visit, FAQ, ...) sit in the usual text column.
 * "(pages)" is a route group: it adds this layout without changing any URL.
 * The market home page is outside it, so its sections can run edge to edge.
 */
export default function MarketPagesLayout({ children }: LayoutProps<"/[market]">) {
  return <Container>{children}</Container>;
}
