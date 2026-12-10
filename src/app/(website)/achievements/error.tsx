"use client";

export default function AchievementsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="achievements-error" role="alert">
      <h1>Achievements are temporarily unavailable</h1>
      <p>We could not load the latest recognition details.</p>
      <button className="button-gold" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
