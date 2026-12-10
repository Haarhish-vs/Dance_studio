import Link from "next/link";
import { getAdminSession } from "@/lib/auth/session";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();

  return (
    <main className="theme-page min-h-screen p-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-heading text-3xl">Admin dashboard</h1>
        <p className="mt-3 text-muted">{session?.email}</p>
        <Link
          className="mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/homepage"
        >
          Manage homepage
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/about"
        >
          Manage About Us page
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/services"
        >
          Manage services
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/costumes"
        >
          Manage costume rentals
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/wedding"
        >
          Manage Wedding Planner
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/achievements"
        >
          Manage Achievements
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/gallery"
        >
          Manage Gallery
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/videos"
        >
          Manage Videos
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/enquiries"
        >
          Manage Enquiries
        </Link>
        <Link
          className="ml-3 mt-8 inline-flex rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
          href="/admin/dashboard/developer"
        >
          Manage Developer Profile
        </Link>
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