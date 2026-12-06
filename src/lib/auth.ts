import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "path_prakash_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "satlok-ashram-path-prakash-seva-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface SessionPayload {
  userId: string;
  username: string;
  role: string;
}

export async function createSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export type AuthenticatedUser = {
  id: string;
  username: string;
  fullName: string;
  phone: string;
  role: "SUPER_ADMIN" | "STATE_ADMIN" | "ASHRAM_ADMIN" | "OPERATOR";
  stateId: string | null;
  ashramId: string | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  state: { id: string; name: string; nameHi: string; code: string } | null;
  ashram: {
    id: string;
    name: string;
    nameHi: string;
    city: string;
    stateId: string;
  } | null;
};

/**
 * Verifies the HTTP-only session cookie AND validates against the database
 * that the user still exists and isActive === true (instant revocation).
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      username: true,
      fullName: true,
      phone: true,
      role: true,
      stateId: true,
      ashramId: true,
      isActive: true,
      lastLoginAt: true,
      state: {
        select: { id: true, name: true, nameHi: true, code: true },
      },
      ashram: {
        select: { id: true, name: true, nameHi: true, city: true, stateId: true },
      },
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return user as AuthenticatedUser;
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env.NODE_ENV === "production",
  };
}
