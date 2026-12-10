"use client";

export default function WeddingAdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="wedding-error" role="alert">
      <h1>Wedding Planner admin is temporarily unavailable</h1>
      <p>We could not load the latest wedding planner data.</p>
      <button className="button-gold" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
