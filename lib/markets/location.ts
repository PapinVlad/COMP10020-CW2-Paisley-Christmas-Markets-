/**
 * A link that opens the market's address in OpenStreetMap. A plain link, not an
 * embedded map: nothing from a third party loads on our page, so there are no
 * cookies or trackers to declare.
 */
export function mapSearchUrl(address: string): string {
  const query = address.trim().replace(/\s+/g, " ");
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;
}
