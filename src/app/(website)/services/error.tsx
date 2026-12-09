"use client";

export default function ServicesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="services-empty-state services-empty-state--error">
      <h1>Services are temporarily unavailable.</h1>
      <p>We could not load the service information. Please try again.</p>
      <button className="button-gold" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
