import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { jsonError, requireAuth } from "@/lib/api-response";
import {
  canManageTargetUser,
  getUserScopeWhere,
  isAdminRole,
  ROLES,
} from "@/lib/rbac";

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Use letters, numbers, underscores, or dots only")
    .transform((v) => v.toLowerCase()),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(16),
  password: z.string().min(6).max(120),
  role: z.enum(["SUPER_ADMIN", "STATE_ADMIN", "ASHRAM_ADMIN", "OPERATOR"]),
  stateId: z.string().trim().nullable().optional(),
  ashramId: z.string().trim().nullable().optional(),
});

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!isAdminRole(auth.user.role)) {
    return jsonError("Operators cannot view or manage team accounts.", 403);
  }

  const scopeWhere = getUserScopeWhere(auth.user);
  const users = await prisma.user.findMany({
    where: scopeWhere,
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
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
      createdAt: true,
      state: { select: { id: true, name: true, nameHi: true, code: true } },
      ashram: { select: { id: true, name: true, nameHi: true, city: true } },
      createdBy: { select: { id: true, username: true, fullName: true } },
      _count: { select: { createdEntries: true } },
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!isAdminRole(auth.user.role)) {
    return jsonError("Only Admins can create team accounts.", 403);
  }

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid user account details.", 400, parsed.error.flatten());
    }

    const data = parsed.data;

    let targetStateId = data.stateId ?? null;
    let targetAshramId = data.ashramId ?? null;

    // Normalize scope fields based on role
    if (data.role === ROLES.SUPER_ADMIN) {
      targetStateId = null;
      targetAshramId = null;
    } else if (data.role === ROLES.STATE_ADMIN) {
      if (!targetStateId) {
        return jsonError("State Admin must be assigned to a State.", 400);
      }
      targetAshramId = null;
    } else if (
      data.role === ROLES.ASHRAM_ADMIN ||
      data.role === ROLES.OPERATOR
    ) {
      if (auth.user.role === ROLES.ASHRAM_ADMIN) {
        targetAshramId = auth.user.ashramId;
        targetStateId = auth.user.stateId;
      }
      if (!targetAshramId) {
        return jsonError("Ashram Admin / Operator must be assigned to an Ashram.", 400);
      }
      const ashram = await prisma.ashram.findUnique({
        where: { id: targetAshramId },
        select: { id: true, stateId: true },
      });
      if (!ashram) {
        return jsonError("Assigned ashram not found.", 404);
      }
      targetStateId = ashram.stateId;
    }

    if (
      !canManageTargetUser(auth.user, data.role, targetStateId, targetAshramId)
    ) {
      return jsonError(
        "You do not have permission to create an account with this role or scope.",
        403
      );
    }

    const existing = await prisma.user.findUnique({
      where: { username: data.username },
    });
    if (existing) {
      return jsonError("This username is already taken.", 409);
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        username: data.username,
        fullName: data.fullName,
        phone: data.phone,
        passwordHash,
        role: data.role,
        stateId: targetStateId,
        ashramId: targetAshramId,
        createdById: auth.user.id,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        phone: true,
        role: true,
        stateId: true,
        ashramId: true,
        isActive: true,
        createdAt: true,
        state: { select: { id: true, name: true, nameHi: true, code: true } },
        ashram: { select: { id: true, name: true, nameHi: true, city: true } },
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return jsonError("Failed to create account.", 500);
  }
}
