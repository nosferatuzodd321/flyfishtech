"use client";

/**
 * Last-resort error boundary — catches errors in the root layout itself.
 * Next.js renders this with its own <html> and <body>, so it can't rely on
 * global providers (theme, toasts, etc.). Keep it minimal and self-contained.ffn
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
          background: "#0a0e1a",
          color: "#e5e7eb",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem 1rem",
        }}
      >
        <div
          style={{
            maxWidth: 420,
            width: "100%",
            background: "#151b2c",
            border: "1px solid #1f2937",
            borderRadius: 16,
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: 20, margin: 0, marginBottom: 8 }}>
            Application error
          </h1>
          <p style={{ color: "#9ca3af", fontSize: 14, marginBottom: 20 }}>
            A critical error occurred and the app needs to reload.
            {error?.digest && (
              <span
                style={{
                  display: "block",
                  marginTop: 8,
                  fontSize: 11,
                  color: "#6b7280",
                  fontFamily: "monospace",
                }}
              >
                Ref: {error.digest}
              </span>
            )}
          </p>
          <button
            onClick={() => reset()}
            style={{
              background: "#f28a50",
              color: "white",
              border: 0,
              padding: "0.6rem 1.2rem",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
