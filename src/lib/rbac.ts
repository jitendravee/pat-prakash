import type { Prisma } from "@prisma/client";
import type { AuthenticatedUser } from "./auth";

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  STATE_ADMIN: "STATE_ADMIN",
  ASHRAM_ADMIN: "ASHRAM_ADMIN",
  OPERATOR: "OPERATOR",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export function isAdminRole(role: string): boolean {
  return (
    role === ROLES.SUPER_ADMIN ||
    role === ROLES.STATE_ADMIN ||
    role === ROLES.ASHRAM_ADMIN
  );
}

export function canAccessAnalytics(user: AuthenticatedUser): boolean {
  return isAdminRole(user.role);
}

export function canDeleteEntry(
  user: AuthenticatedUser,
  entryAshramId: string,
  entryStateId: string
): boolean {
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (user.role === ROLES.STATE_ADMIN) return user.stateId === entryStateId;
  if (user.role === ROLES.ASHRAM_ADMIN) return user.ashramId === entryAshramId;
  return false;
}

export function canCheckInEntry(
  user: AuthenticatedUser,
  entryAshramId: string,
  entryStateId: string
): boolean {
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (user.role === ROLES.STATE_ADMIN) return user.stateId === entryStateId;
  if (user.role === ROLES.ASHRAM_ADMIN || user.role === ROLES.OPERATOR) {
    return user.ashramId === entryAshramId;
  }
  return false;
}

export function canEditEntryFields(
  user: AuthenticatedUser,
  entry: { ashramId: string; createdById: string; ashram: { stateId: string } }
): boolean {
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (user.role === ROLES.STATE_ADMIN) {
    return user.stateId === entry.ashram.stateId;
  }
  if (user.role === ROLES.ASHRAM_ADMIN) {
    return user.ashramId === entry.ashramId;
  }
  if (user.role === ROLES.OPERATOR) {
    return user.ashramId === entry.ashramId && entry.createdById === user.id;
  }
  return false;
}

export function canManageAshram(
  user: AuthenticatedUser,
  ashramStateId: string,
  ashramId?: string
): boolean {
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (user.role === ROLES.STATE_ADMIN) return user.stateId === ashramStateId;
  if (user.role === ROLES.ASHRAM_ADMIN && ashramId) {
    return user.ashramId === ashramId;
  }
  return false;
}

/**
 * Checks if `actor` is allowed to create/manage a user of `targetRole`
 * scoped to `targetStateId` and `targetAshramId`.
 */
export function canManageTargetUser(
  actor: AuthenticatedUser,
  targetRole: string,
  targetStateId: string | null,
  targetAshramId: string | null
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) {
    return true;
  }
  if (actor.role === ROLES.STATE_ADMIN) {
    if (
      targetRole !== ROLES.ASHRAM_ADMIN &&
      targetRole !== ROLES.OPERATOR
    ) {
      return false;
    }
    return Boolean(actor.stateId && targetStateId === actor.stateId);
  }
  if (actor.role === ROLES.ASHRAM_ADMIN) {
    if (targetRole !== ROLES.OPERATOR) {
      return false;
    }
    return Boolean(actor.ashramId && targetAshramId === actor.ashramId);
  }
  return false;
}

export function getAshramScopeWhere(
  user: AuthenticatedUser
): Prisma.AshramWhereInput {
  if (user.role === ROLES.SUPER_ADMIN) return {};
  if (user.role === ROLES.STATE_ADMIN) {
    return { stateId: user.stateId ?? "__NONE__" };
  }
  return { id: user.ashramId ?? "__NONE__" };
}

export function getEntryScopeWhere(
  user: AuthenticatedUser
): Prisma.PathEntryWhereInput {
  if (user.role === ROLES.SUPER_ADMIN) return {};
  if (user.role === ROLES.STATE_ADMIN) {
    return { ashram: { stateId: user.stateId ?? "__NONE__" } };
  }
  return { ashramId: user.ashramId ?? "__NONE__" };
}

export function getUserScopeWhere(
  user: AuthenticatedUser
): Prisma.UserWhereInput {
  if (user.role === ROLES.SUPER_ADMIN) return {};
  if (user.role === ROLES.STATE_ADMIN) {
    return {
      stateId: user.stateId ?? "__NONE__",
      role: { in: [ROLES.ASHRAM_ADMIN, ROLES.OPERATOR] },
    };
  }
  if (user.role === ROLES.ASHRAM_ADMIN) {
    return {
      ashramId: user.ashramId ?? "__NONE__",
      role: ROLES.OPERATOR,
    };
  }
  return { id: "__NONE__" };
}
