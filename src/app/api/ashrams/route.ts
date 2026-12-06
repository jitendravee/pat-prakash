import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { getAshramScopeWhere, ROLES } from "@/lib/rbac";

const createAshramSchema = z.object({
  name: z.string().trim().min(2).max(120),
  nameHi: z.string().trim().min(1).max(120),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(4).max(250),
  stateId: z.string().trim().min(1),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const stateIdParam = req.nextUrl.searchParams.get("stateId");
  const scopeWhere = getAshramScopeWhere(auth.user);

  const ashrams = await prisma.ashram.findMany({
    where: {
      AND: [
        scopeWhere,
        stateIdParam && stateIdParam !== "ALL" ? { stateId: stateIdParam } : {},
      ],
    },
    orderBy: [{ state: { name: "asc" } }, { name: "asc" }],
    include: {
      state: { select: { id: true, name: true, nameHi: true, code: true } },
      _count: {
        select: { users: true, entries: true },
      },
    },
  });

  return NextResponse.json({ ashrams });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (
    auth.user.role !== ROLES.SUPER_ADMIN &&
    auth.user.role !== ROLES.STATE_ADMIN
  ) {
    return jsonError("Insufficient permissions to add an ashram.", 403);
  }

  try {
    const body = await req.json();
    const parsed = createAshramSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid ashram details.", 400, parsed.error.flatten());
    }

    if (
      auth.user.role === ROLES.STATE_ADMIN &&
      parsed.data.stateId !== auth.user.stateId
    ) {
      return jsonError(
        "State Admins can only create ashrams within their assigned state.",
        403
      );
    }

    const state = await prisma.state.findUnique({
      where: { id: parsed.data.stateId },
    });
    if (!state) {
      return jsonError("Selected state not found.", 404);
    }

    const ashram = await prisma.ashram.create({
      data: parsed.data,
      include: {
        state: { select: { id: true, name: true, nameHi: true, code: true } },
      },
    });

    return NextResponse.json({ ashram }, { status: 201 });
  } catch (err) {
    console.error("Create ashram error:", err);
    return jsonError("Failed to create ashram.", 500);
  }
}
