'use client';

// Last resort: a failure in the root layout itself, where app/error.tsx can no
// longer render because the layout that wraps it is the thing that broke. This
// boundary must supply its own <html> and <body>, and cannot rely on the app's
// components or fonts — so the styles here are deliberately inline.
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
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: '1.5rem',
          background: '#ffffff',
          color: '#171717',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        }}
      >
        <div style={{ maxWidth: '22rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>
            Handdown couldn’t load
          </h1>
          <p style={{ margin: '0.5rem 0 1.25rem', color: '#6b7280', fontSize: '0.875rem' }}>
            Something failed before the app could start. Reloading usually fixes it.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: '#6222b1',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.5rem',
              padding: '0.625rem 1.25rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload
          </button>
          {error.digest && (
            <p style={{ marginTop: '1rem', fontSize: '0.6875rem', color: '#6b7280' }}>
              Reference: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
