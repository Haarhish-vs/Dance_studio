import { getAdminSession } from "@/lib/auth/session";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();

  return (
    <main className="theme-page min-h-screen p-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-heading text-3xl">Admin dashboard</h1>
        <p className="mt-3 text-muted">{session?.email}</p>
        <form action="/api/admin/logout" method="post" className="mt-8">
          <button
            type="submit"
            className="rounded border border-border px-4 py-2 text-accent"
          >
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}