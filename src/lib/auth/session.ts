import "server-only";

import { cookies } from "next/headers";
import { errors, SignJWT, jwtVerify } from "jose";
import { requireServerEnv } from "@/lib/env";

export const ADMIN_SESSION_COOKIE = "sri_abinayas_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;
export const ADMIN_SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: ADMIN_SESSION_MAX_AGE,
};

const sessionIssuer = "sri-abinayas";
const sessionAudience = "sri-abinayas-admin";

function getAuthKey() {
  const secret = requireServerEnv("AUTH_SECRET");

  if (new TextEncoder().encode(secret).byteLength < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 bytes.");
  }

  return new TextEncoder().encode(secret);
}

export async function createAdminSessionToken() {
  const email = requireServerEnv("ADMIN_EMAIL").trim().toLowerCase();

  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(sessionIssuer)
    .setAudience(sessionAudience)
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_MAX_AGE}s`)
    .sign(getAuthKey());
}

export async function verifyAdminSessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getAuthKey(), {
      algorithms: ["HS256"],
      issuer: sessionIssuer,
      audience: sessionAudience,
    });
    const configuredEmail = requireServerEnv("ADMIN_EMAIL").trim().toLowerCase();

    if (
      payload.role !== "admin" ||
      typeof payload.sub !== "string" ||
      payload.sub.toLowerCase() !== configuredEmail
    ) {
      return null;
    }

    return { email: payload.sub };
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return null;
    }

    throw error;
  }
}

export async function getAdminSession() {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  return token ? verifyAdminSessionToken(token) : null;
}
