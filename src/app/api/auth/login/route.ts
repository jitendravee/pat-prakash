import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { jsonError } from "@/lib/api-response";

const loginSchema = z.object({
  username: z.string().trim().min(2).max(60),
  password: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Please enter both username and password.", 400);
    }

    const username = parsed.data.username.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        state: { select: { id: true, name: true, nameHi: true, code: true } },
        ashram: {
          select: { id: true, name: true, nameHi: true, city: true, stateId: true },
        },
      },
    });

    if (!user) {
      return jsonError("Invalid username or password.", 401);
    }

    if (!user.isActive) {
      return jsonError(
        "This account has been deactivated. Please contact your administrator.",
        403
      );
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      return jsonError("Invalid username or password.", 401);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await createSessionToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        stateId: user.stateId,
        ashramId: user.ashramId,
        state: user.state,
        ashram: user.ashram,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return jsonError("Unable to sign in right now.", 500);
  }
}
