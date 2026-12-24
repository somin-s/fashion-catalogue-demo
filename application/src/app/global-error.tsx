"use client";

/**
 * Last-resort error boundary — replaces the entire <html> when even the
 * root layout fails. No fonts, no header, no AI panel; just a brand-tinted
 * holding page. Per Next.js docs, this MUST render its own <html> + <body>.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#F5EFE6",
          color: "#1A1A1A",
          fontFamily: "Georgia, 'EB Garamond', serif",
        }}
      >
        <div style={{ maxWidth: 480, padding: "0 24px", textAlign: "center" }}>
          <p
            style={{
              fontSize: 10,
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              color: "#7A7368",
            }}
          >
            Solène · halt
          </p>
          <h1
            style={{
              marginTop: 16,
              fontSize: 44,
              fontStyle: "italic",
              fontWeight: 400,
              letterSpacing: "-0.02em",
              lineHeight: 1.1,
            }}
          >
            Something stopped working.
          </h1>
          <p
            style={{
              marginTop: 20,
              fontSize: 14,
              lineHeight: 1.65,
              color: "#5C564E",
            }}
          >
            The shop is briefly out of step with itself. Reload — it&apos;s usually back in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 36,
              padding: "14px 28px",
              fontSize: 11,
              letterSpacing: "0.25em",
              textTransform: "uppercase",
              background: "#1A1A1A",
              color: "#F5EFE6",
              border: "none",
              borderRadius: 2,
              cursor: "pointer",
            }}
          >
            Reload
          </button>
          {error.digest && (
            <p
              style={{
                marginTop: 48,
                fontSize: 10,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "#A39C8E",
              }}
            >
              Reference · {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
