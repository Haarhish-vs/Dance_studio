"use client";

export default function WeddingPlannerError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="wedding-error" role="alert">
      <h1>Wedding Planner is temporarily unavailable</h1>
      <p>We could not load the latest wedding planning content.</p>
      <button className="button-gold" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
