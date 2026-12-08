"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="theme-page flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h2 className="font-heading text-2xl">Something went wrong</h2>
      <button
        className="rounded bg-accent px-4 py-2 font-semibold text-black"
        onClick={reset}
        type="button"
      >
        Try again
      </button>
    </main>
  );
}