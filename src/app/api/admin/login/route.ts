import { compare } from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_COOKIE_OPTIONS,
  createAdminSessionToken,
} from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { requireServerEnv } from "@/lib/env";

const loginSchema = z
  .object({
    email: z.string().email().max(254),
    password: z.string().min(1).max(256),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request rejected." }, { status: 403 });
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const adminEmail = requireServerEnv("ADMIN_EMAIL").trim().toLowerCase();
  const passwordHash = requireServerEnv("ADMIN_PASSWORD_HASH");
  const passwordMatches = await compare(parsed.data.password, passwordHash);
  const emailMatches = parsed.data.email.trim().toLowerCase() === adminEmail;

  if (!emailMatches || !passwordMatches) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  const token = await createAdminSessionToken();
  const response = NextResponse.json({ ok: true });

  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    token,
    ADMIN_SESSION_COOKIE_OPTIONS,
  );

  return response;
}
