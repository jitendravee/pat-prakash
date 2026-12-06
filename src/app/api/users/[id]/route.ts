import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { jsonError, requireAuth } from "@/lib/api-response";
import { canManageTargetUser, isAdminRole } from "@/lib/rbac";

const patchUserSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(10).max(16).optional(),
  password: z.string().min(6).max(120).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!isAdminRole(auth.user.role)) {
    return jsonError("Insufficient permissions.", 403);
  }

  const { id } = await context.params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return jsonError("User account not found.", 404);
  }

  if (
    !canManageTargetUser(
      auth.user,
      target.role,
      target.stateId,
      target.ashramId
    )
  ) {
    return jsonError(
      "You do not have permission to manage this user account.",
      403
    );
  }

  try {
    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid update payload.", 400, parsed.error.flatten());
    }

    if (target.id === auth.user.id && parsed.data.isActive === false) {
      return jsonError("You cannot deactivate your own active account.", 400);
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.fullName !== undefined) updateData.fullName = parsed.data.fullName;
    if (parsed.data.phone !== undefined) updateData.phone = parsed.data.phone;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    if (parsed.data.password !== undefined) {
      updateData.passwordHash = await hashPassword(parsed.data.password);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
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
        state: { select: { id: true, name: true, nameHi: true, code: true } },
        ashram: { select: { id: true, name: true, nameHi: true, city: true } },
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Patch user error:", err);
    return jsonError("Failed to update user account.", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!isAdminRole(auth.user.role)) {
    return jsonError("Insufficient permissions.", 403);
  }

  const { id } = await context.params;
  if (id === auth.user.id) {
    return jsonError("You cannot delete your own account.", 400);
  }

  const target = await prisma.user.findUnique({
    where: { id },
    include: {
      _count: {
        select: { createdEntries: true, updatedEntries: true, createdUsers: true },
      },
    },
  });
  if (!target) {
    return jsonError("User account not found.", 404);
  }

  if (
    !canManageTargetUser(
      auth.user,
      target.role,
      target.stateId,
      target.ashramId
    )
  ) {
    return jsonError(
      "You do not have permission to delete this user account.",
      403
    );
  }

  if (
    target._count.createdEntries > 0 ||
    target._count.updatedEntries > 0 ||
    target._count.createdUsers > 0
  ) {
    // Preserve audit trail safely by deactivating instead of breaking FKs
    const deactivated = await prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, username: true, isActive: true },
    });
    return NextResponse.json({
      ok: true,
      deactivatedInstead: true,
      message:
        "Account has logged Path Prakash audit history, so it was deactivated instead of permanently deleted.",
      user: deactivated,
    });
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true, deactivatedInstead: false });
}
