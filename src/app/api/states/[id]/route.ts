import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { ROLES } from "@/lib/rbac";

const patchStateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  nameHi: z.string().trim().min(1).max(80).optional(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(5)
    .transform((v) => v.toUpperCase())
    .optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role !== ROLES.SUPER_ADMIN) {
    return jsonError("Only Super Admin can update states.", 403);
  }

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = patchStateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid state update.", 400, parsed.error.flatten());
    }

    const state = await prisma.state.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ state });
  } catch (err) {
    console.error("Update state error:", err);
    return jsonError("State not found or update failed.", 404);
  }
}
