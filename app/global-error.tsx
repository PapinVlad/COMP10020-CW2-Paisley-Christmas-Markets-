"use client";

/**
 * The last resort, when even the root layout fails: it replaces the whole
 * document, so it brings its own <html> and plain styles.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-GB">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#1e2f57", color: "#f4f7fb", padding: "3rem 1rem", lineHeight: 1.5 }}>
        <main style={{ maxWidth: "36rem", margin: "0 auto" }}>
          <h1 style={{ fontSize: "2rem" }}>Something went wrong</h1>
          <p>The site could not be loaded just now. Try again in a moment.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ marginTop: "1rem", padding: "0.75rem 1.25rem", background: "#f4b63c", color: "#101a33", border: 0, fontSize: "1rem", cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
