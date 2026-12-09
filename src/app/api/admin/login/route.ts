import { compare } from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_COOKIE_OPTIONS,
  createAdminSessionToken,
} from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { requireServerEnv } from "@/lib/env";
import { adminLoginSchema } from "@/lib/validation/admin";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  const parsed = await parseJsonBody(request, adminLoginSchema);

  if (!parsed.success) {
    return parsed.response;
  }

  const adminEmail = requireServerEnv("ADMIN_EMAIL").trim().toLowerCase();
  const passwordHash = requireServerEnv("ADMIN_PASSWORD_HASH");
  const passwordMatches = await compare(parsed.data.password, passwordHash);
  const emailMatches = parsed.data.email.trim().toLowerCase() === adminEmail;

  if (!emailMatches || !passwordMatches) {
    return apiErrorResponse(
      "UNAUTHORIZED",
      "Invalid email or password.",
      401,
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
