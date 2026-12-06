import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { ROLES } from "@/lib/rbac";

const createStateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameHi: z.string().trim().min(1).max(80),
  code: z
    .string()
    .trim()
    .min(2)
    .max(5)
    .transform((v) => v.toUpperCase()),
});

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const where =
    auth.user.role === ROLES.SUPER_ADMIN
      ? {}
      : auth.user.stateId
        ? { id: auth.user.stateId }
        : {};

  const states = await prisma.state.findMany({
    where,
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { ashrams: true, users: true },
      },
    },
  });

  return NextResponse.json({ states });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role !== ROLES.SUPER_ADMIN) {
    return jsonError("Only Super Admin can create states.", 403);
  }

  try {
    const body = await req.json();
    const parsed = createStateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid state details.", 400, parsed.error.flatten());
    }

    const existing = await prisma.state.findFirst({
      where: {
        OR: [{ name: parsed.data.name }, { code: parsed.data.code }],
      },
    });
    if (existing) {
      return jsonError("A state with this name or code already exists.", 409);
    }

    const state = await prisma.state.create({
      data: parsed.data,
    });

    return NextResponse.json({ state }, { status: 201 });
  } catch (err) {
    console.error("Create state error:", err);
    return jsonError("Failed to create state.", 500);
  }
}
