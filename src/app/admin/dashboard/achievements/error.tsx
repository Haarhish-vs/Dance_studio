"use client";

export default function AchievementsAdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="achievements-error" role="alert">
      <h1>Achievements admin is temporarily unavailable</h1>
      <p>We could not load achievement records.</p>
      <button className="button-gold" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
