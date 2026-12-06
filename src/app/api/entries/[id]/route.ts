import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import {
  canCheckInEntry,
  canDeleteEntry,
  canEditEntryFields,
} from "@/lib/rbac";
import { getSlotTimes, getTotalSlotsCount } from "@/lib/slots";

const patchEntrySchema = z.object({
  status: z.enum(["SCHEDULED", "ARRIVED", "COMPLETED", "MISSED"]).optional(),
  slotIndex: z.number().int().min(0).optional(),
  actualArrivalTime: z.string().nullable().optional(),
  remarks: z.string().trim().max(400).nullable().optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  age: z.number().int().min(5).max(110).nullable().optional(),
  cityVillage: z.string().trim().min(2).max(100).optional(),
  naamDikshaStatus: z
    .enum(["TAKEN", "NOT_TAKEN", "FIRST_MANTRA", "SATNAAM", "SARNAAM"])
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.pathEntry.findUnique({
    where: { id },
    include: {
      ashram: { select: { id: true, stateId: true, name: true } },
      event: true,
      devotee: true,
    },
  });

  if (!existing) {
    return jsonError("Entry not found.", 404);
  }

  if (!canCheckInEntry(auth.user, existing.ashramId, existing.ashram.stateId)) {
    return jsonError("You cannot modify entries outside your ashram scope.", 403);
  }

  try {
    const body = await req.json();
    const parsed = patchEntrySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid update payload.", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    const isFieldEditRequested =
      data.slotIndex !== undefined ||
      data.fullName !== undefined ||
      data.gender !== undefined ||
      data.age !== undefined ||
      data.cityVillage !== undefined ||
      data.naamDikshaStatus !== undefined ||
      data.remarks !== undefined;

    if (
      isFieldEditRequested &&
      !canEditEntryFields(auth.user, {
        ashramId: existing.ashramId,
        createdById: existing.createdById,
        ashram: { stateId: existing.ashram.stateId },
      })
    ) {
      return jsonError(
        "Operators can update arrival status for any ashram entry, but full field edits are restricted to the creator or an Admin.",
        403
      );
    }

    // Update devotee profile fields if edited
    if (
      data.fullName !== undefined ||
      data.gender !== undefined ||
      data.age !== undefined ||
      data.cityVillage !== undefined ||
      data.naamDikshaStatus !== undefined
    ) {
      await prisma.devotee.update({
        where: { id: existing.devoteeId },
        data: {
          ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
          ...(data.gender !== undefined ? { gender: data.gender } : {}),
          ...(data.age !== undefined ? { age: data.age } : {}),
          ...(data.cityVillage !== undefined
            ? { cityVillage: data.cityVillage }
            : {}),
          ...(data.naamDikshaStatus !== undefined
            ? { naamDikshaStatus: data.naamDikshaStatus }
            : {}),
        },
      });
    }

    let slotIndex = existing.slotIndex;
    let slotStartTime = existing.slotStartTime;
    let slotEndTime = existing.slotEndTime;

    if (data.slotIndex !== undefined && data.slotIndex !== existing.slotIndex) {
      const totalSlots = getTotalSlotsCount(existing.event);
      if (data.slotIndex < 0 || data.slotIndex >= totalSlots) {
        return jsonError("Invalid slot index for this event.", 400);
      }

      const conflicting = await prisma.pathEntry.count({
        where: {
          id: { not: existing.id },
          eventId: existing.eventId,
          ashramId: existing.ashramId,
          slotIndex: data.slotIndex,
          status: { not: "MISSED" },
        },
      });
      if (conflicting >= existing.event.maxPerSlot) {
        return jsonError("Target slot is already occupied.", 409);
      }

      slotIndex = data.slotIndex;
      const times = getSlotTimes(existing.event, slotIndex);
      slotStartTime = times.slotStartTime;
      slotEndTime = times.slotEndTime;
    }

    const nextStatus = data.status ?? existing.status;
    let actualArrivalTime = existing.actualArrivalTime;
    let actualCompletionTime = existing.actualCompletionTime;

    if (data.actualArrivalTime !== undefined) {
      actualArrivalTime = data.actualArrivalTime
        ? new Date(data.actualArrivalTime)
        : null;
    } else if (data.status === "ARRIVED" && !actualArrivalTime) {
      actualArrivalTime = new Date();
    } else if (data.status === "COMPLETED") {
      if (!actualArrivalTime) actualArrivalTime = new Date();
      actualCompletionTime = new Date();
    } else if (data.status === "SCHEDULED") {
      actualArrivalTime = null;
      actualCompletionTime = null;
    }

    const updated = await prisma.pathEntry.update({
      where: { id },
      data: {
        slotIndex,
        slotStartTime,
        slotEndTime,
        status: nextStatus,
        actualArrivalTime,
        actualCompletionTime,
        ...(data.remarks !== undefined ? { remarks: data.remarks } : {}),
        updatedById: auth.user.id,
      },
      include: {
        devotee: true,
        ashram: {
          select: {
            id: true,
            name: true,
            nameHi: true,
            city: true,
            stateId: true,
            state: { select: { id: true, name: true, nameHi: true, code: true } },
          },
        },
        createdBy: {
          select: { id: true, username: true, fullName: true, role: true },
        },
        updatedBy: {
          select: { id: true, username: true, fullName: true },
        },
      },
    });

    return NextResponse.json({ entry: updated });
  } catch (err) {
    console.error("Update entry error:", err);
    return jsonError("Failed to update entry.", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.pathEntry.findUnique({
    where: { id },
    include: { ashram: { select: { stateId: true } } },
  });

  if (!existing) {
    return jsonError("Entry not found.", 404);
  }

  if (!canDeleteEntry(auth.user, existing.ashramId, existing.ashram.stateId)) {
    return jsonError("Only Ashram, State, or Super Admins can delete entries.", 403);
  }

  await prisma.pathEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
