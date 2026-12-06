import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { canManageAshram, ROLES } from "@/lib/rbac";

const patchAshramSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  nameHi: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  address: z.string().trim().min(4).max(250).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (
    auth.user.role !== ROLES.SUPER_ADMIN &&
    auth.user.role !== ROLES.STATE_ADMIN
  ) {
    return jsonError("Insufficient permissions to update ashram.", 403);
  }

  const { id } = await context.params;
  const existing = await prisma.ashram.findUnique({ where: { id } });
  if (!existing) {
    return jsonError("Ashram not found.", 404);
  }

  if (!canManageAshram(auth.user, existing.stateId, existing.id)) {
    return jsonError("You cannot modify an ashram outside your state.", 403);
  }

  try {
    const body = await req.json();
    const parsed = patchAshramSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid ashram update.", 400, parsed.error.flatten());
    }

    const ashram = await prisma.ashram.update({
      where: { id },
      data: parsed.data,
      include: {
        state: { select: { id: true, name: true, nameHi: true, code: true } },
      },
    });

    return NextResponse.json({ ashram });
  } catch (err) {
    console.error("Update ashram error:", err);
    return jsonError("Failed to update ashram.", 500);
  }
}
