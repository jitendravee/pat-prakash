"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { RoleBadge } from "@/components/Badges";
import { useLanguage } from "@/components/LanguageProvider";

interface TeamUser {
  id: string;
  username: string;
  fullName: string;
  phone: string;
  role: "SUPER_ADMIN" | "STATE_ADMIN" | "ASHRAM_ADMIN" | "OPERATOR";
  stateId: string | null;
  ashramId: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  state: { id: string; name: string; code: string } | null;
  ashram: { id: string; name: string; city: string } | null;
  createdBy: { username: string; fullName: string } | null;
  _count: { createdEntries: number };
}

interface StateOpt {
  id: string;
  name: string;
  code: string;
}

interface AshramOpt {
  id: string;
  name: string;
  stateId: string;
}

export default function TeamPage() {
  const { t } = useLanguage();

  const [me, setMe] = useState<{
    id: string;
    role: string;
    stateId: string | null;
    ashramId: string | null;
  } | null>(null);
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [states, setStates] = useState<StateOpt[]>([]);
  const [ashrams, setAshrams] = useState<AshramOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  // Create User Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [cUsername, setCUsername] = useState("");
  const [cFullName, setCFullName] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cRole, setCRole] = useState<
    "STATE_ADMIN" | "ASHRAM_ADMIN" | "OPERATOR" | "SUPER_ADMIN"
  >("OPERATOR");
  const [cStateId, setCStateId] = useState("");
  const [cAshramId, setCAshramId] = useState("");
  const [cPassword, setCPassword] = useState("");
  const [showCreatePwd, setShowCreatePwd] = useState(false);
  const [cErr, setCErr] = useState<string | null>(null);
  const [cSaving, setCSaving] = useState(false);

  // Reset Password Modal
  const [pwdTarget, setPwdTarget] = useState<TeamUser | null>(null);
  const [newPwd, setNewPwd] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<TeamUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, uRes, sRes, aRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/users"),
        fetch("/api/states"),
        fetch("/api/ashrams"),
      ]);
      const meJ = await meRes.json();
      setMe(meJ.user ?? null);

      if (uRes.status === 403 || meJ.user?.role === "OPERATOR") {
        setForbidden(true);
        return;
      }

      const [uJ, sJ, aJ] = await Promise.all([
        uRes.json(),
        sRes.json(),
        aRes.json(),
      ]);
      setUsers(uJ.users ?? []);
      setStates(sJ.states ?? []);
      setAshrams(aJ.ashrams ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#";
    let out = "Seva@";
    for (let i = 0; i < 5; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const openCreateModal = () => {
    setCUsername("");
    setCFullName("");
    setCPhone("");
    const defaultRole =
      me?.role === "SUPER_ADMIN"
        ? "STATE_ADMIN"
        : me?.role === "STATE_ADMIN"
          ? "ASHRAM_ADMIN"
          : "OPERATOR";
    setCRole(defaultRole);
    setCStateId(me?.stateId || states[0]?.id || "");
    setCAshramId(me?.ashramId || ashrams[0]?.id || "");
    setCPassword(generatePassword());
    setShowCreatePwd(true);
    setCErr(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCErr(null);
    setCSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cUsername,
          fullName: cFullName,
          phone: cPhone,
          password: cPassword,
          role: cRole,
          stateId: cRole === "SUPER_ADMIN" ? null : cStateId || null,
          ashramId:
            cRole === "ASHRAM_ADMIN" || cRole === "OPERATOR"
              ? cAshramId || null
              : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCErr(data.error || "Failed to create account.");
        setCSaving(false);
        return;
      }
      setCreateOpen(false);
      showToast(
        "ok",
        `Created @${data.user.username}. Share password carefully with the sevadar.`
      );
      await loadAll();
    } catch {
      setCErr("Network error creating account.");
    } finally {
      setCSaving(false);
    }
  };

  const toggleActive = async (u: TeamUser) => {
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.error || "Failed to update status.");
      return;
    }
    showToast(
      "ok",
      `@${u.username} is now ${!u.isActive ? "Active" : "Deactivated"}.`
    );
    await loadAll();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdTarget) return;
    setPwdSaving(true);
    try {
      const res = await fetch(`/api/users/${pwdTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPwd }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to reset password.");
      } else {
        showToast("ok", `Password updated for @${pwdTarget.username}.`);
        setPwdTarget(null);
      }
    } finally {
      setPwdSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Delete failed.");
      } else {
        showToast(
          "ok",
          data.message || `Removed account @${deleteTarget.username}.`
        );
        setDeleteTarget(null);
        await loadAll();
      }
    } finally {
      setDeleting(false);
    }
  };

  if (forbidden) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-800" />
        <h1 className="font-devotional mt-3 text-xl font-bold text-[#6B1616]">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Only Ashram Heads, State Heads, and Super Admin can manage accounts and
          passwords.
        </p>
        <Link
          href="/portal/desk"
          className="mt-5 inline-flex rounded-xl bg-[#D95F02] px-4 py-2 text-sm font-bold text-white"
        >
          Return to Seva Desk
        </Link>
      </div>
    );
  }

  const allowedRoleOptions: (
    | "SUPER_ADMIN"
    | "STATE_ADMIN"
    | "ASHRAM_ADMIN"
    | "OPERATOR"
  )[] =
    me?.role === "SUPER_ADMIN"
      ? ["STATE_ADMIN", "ASHRAM_ADMIN", "OPERATOR", "SUPER_ADMIN"]
      : me?.role === "STATE_ADMIN"
        ? ["ASHRAM_ADMIN", "OPERATOR"]
        : ["OPERATOR"];

  const filteredAshramsForCreate =
    cStateId && me?.role === "SUPER_ADMIN"
      ? ashrams.filter((a) => a.stateId === cStateId)
      : ashrams;

  return (
    <div className="space-y-6">
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-rose-300 bg-rose-50 text-rose-900"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-700" />
          )}
          <span>{toast.msg}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-devotional text-2xl font-bold text-[#6B1616]">
            {t("navTeam")}
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Cascading password-protected access within your hierarchy scope.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#D95F02] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#B44B00]"
        >
          <Plus className="h-4 w-4" />
          Add Sevadar / Admin
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#EADFCB] bg-white p-10 text-center text-sm text-[#57534E]">
          Loading team directory...
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="team-table-cap"
          className="table-wrapper"
        >
          <table>
            <caption id="team-table-cap" className="visually-hidden">
              Team Accounts & Credentials
            </caption>
            <thead>
              <tr>
                <th>Name & Username</th>
                <th>Role</th>
                <th>Assigned Scope</th>
                <th>Phone</th>
                <th>Entries Logged</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <th>
                    <div className="font-bold text-[#6B1616]">{u.fullName}</div>
                    <div className="font-mono text-xs font-normal text-[#57534E]">
                      @{u.username}
                    </div>
                  </th>
                  <td data-label="Role">
                    <RoleBadge role={u.role} />
                  </td>
                  <td data-label="Assigned Scope">
                    {u.ashram
                      ? `${u.ashram.name} (${u.state?.code ?? ""})`
                      : u.state
                        ? `${u.state.name} State`
                        : "All India (HQ)"}
                  </td>
                  <td data-label="Phone">{u.phone}</td>
                  <td data-label="Entries Logged" className="font-bold">
                    {u._count.createdEntries}
                  </td>
                  <td data-label="Status">
                    {u.isActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        <UserCheck className="h-3.5 w-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                        <UserX className="h-3.5 w-3.5" />
                        Inactive
                      </span>
                    )}
                  </td>
                  <td data-label="Actions">
                    {u.id !== me?.id ? (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPwdTarget(u);
                            setNewPwd(generatePassword());
                            setShowNewPwd(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EADFCB] bg-white px-2.5 py-1 text-xs font-semibold text-[#6B1616] hover:bg-[#FDF7EC]"
                        >
                          <KeyRound className="h-3 w-3" />
                          Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(u)}
                          className="rounded-lg border border-[#EADFCB] bg-white px-2.5 py-1 text-xs font-semibold text-[#57534E] hover:bg-[#FDF7EC]"
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          aria-label={`Delete ${u.username}`}
                          className="rounded-lg border border-rose-200 bg-white px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs italic text-[#78716C]">
                        Current session
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create User Modal */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Sevadar / Admin Account"
        subtitle="Set login ID and password for this hierarchy tier."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {cErr ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900"
            >
              {cErr}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="c-fullname" className="text-sm font-semibold">
                Full Name <span className="text-rose-700">*</span>
              </label>
              <input
                id="c-fullname"
                type="text"
                required
                value={cFullName}
                onChange={(e) => setCFullName(e.target.value)}
                placeholder="e.g. Suresh Das"
                className="seva-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="c-phone" className="text-sm font-semibold">
                Phone <span className="text-rose-700">*</span>
              </label>
              <input
                id="c-phone"
                type="tel"
                inputMode="numeric"
                required
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="seva-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="c-username" className="text-sm font-semibold">
                Login Username <span className="text-rose-700">*</span>
              </label>
              <input
                id="c-username"
                type="text"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={cUsername}
                onChange={(e) => setCUsername(e.target.value)}
                placeholder="e.g. pune_op4"
                className="seva-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="c-role" className="text-sm font-semibold">
                Role <span className="text-rose-700">*</span>
              </label>
              <select
                id="c-role"
                value={cRole}
                onChange={(e) => setCRole(e.target.value as typeof cRole)}
                className="seva-input w-full"
              >
                {allowedRoleOptions.map((r) => (
                  <option key={r} value={r}>
                    {r.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            {me?.role === "SUPER_ADMIN" && cRole !== "SUPER_ADMIN" ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="c-state" className="text-sm font-semibold">
                  State
                </label>
                <select
                  id="c-state"
                  value={cStateId}
                  onChange={(e) => {
                    setCStateId(e.target.value);
                    const firstAsh = ashrams.find(
                      (a) => a.stateId === e.target.value
                    );
                    if (firstAsh) setCAshramId(firstAsh.id);
                  }}
                  className="seva-input w-full"
                >
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {(cRole === "ASHRAM_ADMIN" || cRole === "OPERATOR") &&
            me?.role !== "ASHRAM_ADMIN" ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="c-ashram" className="text-sm font-semibold">
                  Ashram
                </label>
                <select
                  id="c-ashram"
                  value={cAshramId}
                  onChange={(e) => setCAshramId(e.target.value)}
                  className="seva-input w-full"
                >
                  {filteredAshramsForCreate.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label htmlFor="c-password" className="text-sm font-semibold">
                  Initial Password (min 6 chars){" "}
                  <span className="text-rose-700">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCPassword(generatePassword())}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#D95F02] hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Generate
                  </button>
                  <button
                    type="button"
                    aria-pressed={showCreatePwd}
                    onClick={() => setShowCreatePwd((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1616]"
                  >
                    {showCreatePwd ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    {showCreatePwd ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <input
                id="c-password"
                type={showCreatePwd ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                required
                value={cPassword}
                onChange={(e) => setCPassword(e.target.value)}
                className="seva-input w-full font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#EADFCB] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[#EADFCB] px-4 py-2 text-sm font-semibold text-[#57534E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={cSaving}
              className="rounded-xl bg-[#D95F02] px-5 py-2 text-sm font-bold text-white hover:bg-[#B44B00] disabled:opacity-60"
            >
              {cSaving ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Reset Password Modal */}
      <ModalDialog
        open={Boolean(pwdTarget)}
        onClose={() => setPwdTarget(null)}
        title={`Reset Password — @${pwdTarget?.username ?? ""}`}
        maxWidthClass="w-[min(92vw,440px)]"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="reset-pwd" className="text-sm font-semibold">
                New Password
              </label>
              <button
                type="button"
                aria-pressed={showNewPwd}
                onClick={() => setShowNewPwd((v) => !v)}
                className="text-xs font-semibold text-[#6B1616]"
              >
                {showNewPwd ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="reset-pwd"
              type={showNewPwd ? "text" : "password"}
              autoComplete="new-password"
              minLength={6}
              required
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className="seva-input w-full font-mono"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setPwdTarget(null)}
              className="rounded-xl border border-[#EADFCB] px-4 py-2 text-sm font-semibold text-[#57534E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pwdSaving}
              className="rounded-xl bg-[#6B1616] px-4 py-2 text-sm font-bold text-white hover:bg-[#841B1B]"
            >
              {pwdSaving ? "Updating..." : "Save Password"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove User Account?"
        maxWidthClass="w-[min(92vw,440px)]"
      >
        <p className="text-sm text-[#57534E]">
          Confirm removing{" "}
          <strong className="text-[#1E1B18]">
            {deleteTarget?.fullName} (@{deleteTarget?.username})
          </strong>
          . If this user has already logged Path Prakash entries, their account
          will be safely deactivated to preserve audit logs.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-[#EADFCB] px-4 py-2 text-sm font-semibold text-[#1E1B18]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white hover:bg-rose-800"
          >
            {deleting ? "Removing..." : "Confirm Remove"}
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
