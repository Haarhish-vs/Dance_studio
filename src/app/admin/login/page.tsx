"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type LoginFields = z.infer<typeof loginSchema>;

function getSafeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith("/")) {
    return null;
  }

  const target = new URL(value, window.location.origin);

  if (target.origin !== window.location.origin) {
    return null;
  }

  return `${target.pathname}${target.search}${target.hash}`;
}

export default function AdminLoginPage() {
  const [serverError, setServerError] = useState("");
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
  } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        setServerError("Invalid email or password.");
        return;
      }

      const requestedPath = new URLSearchParams(window.location.search).get(
        "next",
      );
      window.location.assign(
        getSafeReturnPath(requestedPath) ?? "/admin/dashboard",
      );
    } catch {
      setServerError("Unable to reach the sign-in service. Try again.");
    }
  });

  return (
    <main className="theme-page flex min-h-screen items-center justify-center px-6 py-12">
      <section className="theme-surface w-full max-w-md rounded-lg border border-border p-8">
        <h1 className="font-heading text-3xl">Admin sign in</h1>
        <p className="mt-2 text-muted">Sri Abinayas administration</p>

        <form className="mt-8 space-y-5" onSubmit={onSubmit} noValidate>
          <div>
            <label className="mb-2 block" htmlFor="email">
              Email
            </label>
            <input
              autoComplete="username"
              className="w-full rounded border border-border bg-background px-3 py-2"
              id="email"
              type="email"
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-accent" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block" htmlFor="password">
              Password
            </label>
            <input
              autoComplete="current-password"
              className="w-full rounded border border-border bg-background px-3 py-2"
              id="password"
              type="password"
              {...register("password")}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-accent" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          {serverError && (
            <p className="text-sm text-accent" role="alert">
              {serverError}
            </p>
          )}

          <button
            className="w-full rounded bg-accent px-4 py-3 font-semibold text-black disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}