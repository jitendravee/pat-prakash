"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Plus, ShieldAlert } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { useLanguage } from "@/components/LanguageProvider";

interface StateItem {
  id: string;
  name: string;
  nameHi: string;
  code: string;
  isActive: boolean;
  _count: { ashrams: number; users: number };
}

interface AshramItem {
  id: string;
  name: string;
  nameHi: string;
  city: string;
  address: string;
  stateId: string;
  isActive: boolean;
  state: { id: string; name: string; code: string };
  _count: { users: number; entries: number };
}

export default function AshramsManagementPage() {
  const { t } = useLanguage();
  const [me, setMe] = useState<{ role: string; stateId: string | null } | null>(
    null
  );
  const [states, setStates] = useState<StateItem[]>([]);
  const [ashrams, setAshrams] = useState<AshramItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [stateModalOpen, setStateModalOpen] = useState(false);
  const [sName, setSName] = useState("");
  const [sNameHi, setSNameHi] = useState("");
  const [sCode, setSCode] = useState("");
  const [sErr, setSErr] = useState<string | null>(null);

  const [ashramModalOpen, setAshramModalOpen] = useState(false);
  const [aName, setAName] = useState("");
  const [aNameHi, setANameHi] = useState("");
  const [aCity, setACity] = useState("");
  const [aAddress, setAAddress] = useState("");
  const [aStateId, setAStateId] = useState("");
  const [aErr, setAErr] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, sRes, aRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/states"),
        fetch("/api/ashrams"),
      ]);
      const meJ = await meRes.json();
      setMe(meJ.user ?? null);

      if (
        meJ.user?.role !== "SUPER_ADMIN" &&
        meJ.user?.role !== "STATE_ADMIN"
      ) {
        setForbidden(true);
        return;
      }

      const [sJ, aJ] = await Promise.all([sRes.json(), aRes.json()]);
      setStates(sJ.states ?? []);
      setAshrams(aJ.ashrams ?? []);
      if (meJ.user?.stateId) setAStateId(meJ.user.stateId);
      else if (sJ.states?.[0]) setAStateId(sJ.states[0].id);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateState = async (e: React.FormEvent) => {
    e.preventDefault();
    setSErr(null);
    const res = await fetch("/api/states", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: sName, nameHi: sNameHi, code: sCode }),
    });
    const d = await res.json();
    if (!res.ok) {
      setSErr(d.error || "Failed to add state.");
      return;
    }
    setStateModalOpen(false);
    setSName("");
    setSNameHi("");
    setSCode("");
    await loadData();
  };

  const handleCreateAshram = async (e: React.FormEvent) => {
    e.preventDefault();
    setAErr(null);
    const res = await fetch("/api/ashrams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: aName,
        nameHi: aNameHi,
        city: aCity,
        address: aAddress,
        stateId: aStateId,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setAErr(d.error || "Failed to add ashram.");
      return;
    }
    setAshramModalOpen(false);
    setAName("");
    setANameHi("");
    setACity("");
    setAAddress("");
    await loadData();
  };

  const toggleAshramActive = async (a: AshramItem) => {
    await fetch(`/api/ashrams/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !a.isActive }),
    });
    await loadData();
  };

  if (forbidden) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-800" />
        <h1 className="font-devotional mt-3 text-xl font-bold text-[#6B1616]">
          State or Super Admin Required
        </h1>
        <Link
          href="/portal/desk"
          className="mt-5 inline-flex rounded-xl bg-[#D95F02] px-4 py-2 text-sm font-bold text-white"
        >
          Back to Seva Desk
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-devotional text-2xl font-bold text-[#6B1616]">
            {t("navAshramsMgmt")}
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Manage States and Satlok Ashram centers participating in Path Prakash Seva.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {me?.role === "SUPER_ADMIN" ? (
            <button
              type="button"
              onClick={() => setStateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D49B2A] bg-[#FFFDF7] px-4 py-2.5 text-sm font-bold text-[#6B1616] hover:bg-[#FDF7EC]"
            >
              <Plus className="h-4 w-4 text-[#D95F02]" />
              Add State
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setAshramModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D95F02] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#B44B00]"
          >
            <Plus className="h-4 w-4" />
            Add Satlok Ashram
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#EADFCB] bg-white p-10 text-center text-sm text-[#57534E]">
          Loading states & ashrams...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {states.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[#D95F02]" />
                    <h2 className="font-devotional text-lg font-bold text-[#6B1616]">
                      {s.name} ({s.code})
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#FDF7EC] px-2.5 py-0.5 text-xs font-bold text-[#6B1616]">
                    {s._count.ashrams} Ashrams
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#57534E]">
                  {s.nameHi} • {s._count.users} Staff Accounts
                </p>
              </div>
            ))}
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="ashrams-table-cap"
            className="table-wrapper"
          >
            <table>
              <caption id="ashrams-table-cap" className="visually-hidden">
                Satlok Ashrams Directory
              </caption>
              <thead>
                <tr>
                  <th>Ashram Name</th>
                  <th>State</th>
                  <th>City</th>
                  <th>Address</th>
                  <th>Staff / Sevas</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {ashrams.map((a) => (
                  <tr key={a.id}>
                    <th>
                      <div className="font-bold text-[#6B1616]">{a.name}</div>
                      <div className="text-xs font-normal text-[#57534E]">
                        {a.nameHi}
                      </div>
                    </th>
                    <td data-label="State">
                      {a.state.name} ({a.state.code})
                    </td>
                    <td data-label="City">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#D95F02]" />
                        {a.city}
                      </span>
                    </td>
                    <td data-label="Address" className="max-w-xs text-xs text-[#57534E]">
                      {a.address}
                    </td>
                    <td data-label="Staff / Sevas">
                      {a._count.users} staff • {a._count.entries} sevas
                    </td>
                    <td data-label="Status">
                      <button
                        type="button"
                        onClick={() => toggleAshramActive(a)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          a.isActive
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-rose-50 text-rose-800"
                        }`}
                      >
                        {a.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Add State Modal */}
      <ModalDialog
        open={stateModalOpen}
        onClose={() => setStateModalOpen(false)}
        title="Add State Region"
      >
        <form onSubmit={handleCreateState} className="space-y-4">
          {sErr ? (
            <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900">
              {sErr}
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="s-name" className="text-sm font-semibold">
              State Name (English)
            </label>
            <input
              id="s-name"
              required
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              placeholder="e.g. Gujarat"
              className="seva-input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="s-name-hi" className="text-sm font-semibold">
              State Name (Hindi)
            </label>
            <input
              id="s-name-hi"
              required
              value={sNameHi}
              onChange={(e) => setSNameHi(e.target.value)}
              placeholder="e.g. गुजरात"
              className="seva-input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="s-code" className="text-sm font-semibold">
              Short Code
            </label>
            <input
              id="s-code"
              required
              maxLength={5}
              value={sCode}
              onChange={(e) => setSCode(e.target.value.toUpperCase())}
              placeholder="e.g. GJ"
              className="seva-input"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setStateModalOpen(false)}
              className="rounded-xl border border-[#EADFCB] px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#D95F02] px-4 py-2 text-sm font-bold text-white"
            >
              Save State
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Add Ashram Modal */}
      <ModalDialog
        open={ashramModalOpen}
        onClose={() => setAshramModalOpen(false)}
        title="Add Satlok Ashram Center"
      >
        <form onSubmit={handleCreateAshram} className="space-y-4">
          {aErr ? (
            <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900">
              {aErr}
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-state" className="text-sm font-semibold">
              State
            </label>
            <select
              id="a-state"
              value={aStateId}
              disabled={me?.role === "STATE_ADMIN"}
              onChange={(e) => setAStateId(e.target.value)}
              className="seva-input"
            >
              {states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-name" className="text-sm font-semibold">
              Ashram Name (English)
            </label>
            <input
              id="a-name"
              required
              value={aName}
              onChange={(e) => setAName(e.target.value)}
              placeholder="e.g. Satlok Ashram Nagpur Center"
              className="seva-input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-name-hi" className="text-sm font-semibold">
              Ashram Name (Hindi)
            </label>
            <input
              id="a-name-hi"
              required
              value={aNameHi}
              onChange={(e) => setANameHi(e.target.value)}
              placeholder="e.g. सतलोक आश्रम नागपुर केंद्र"
              className="seva-input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-city" className="text-sm font-semibold">
              City
            </label>
            <input
              id="a-city"
              required
              value={aCity}
              onChange={(e) => setACity(e.target.value)}
              placeholder="e.g. Nagpur"
              className="seva-input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-addr" className="text-sm font-semibold">
              Address
            </label>
            <textarea
              id="a-addr"
              required
              rows={2}
              value={aAddress}
              onChange={(e) => setAAddress(e.target.value)}
              placeholder="Full ashram address"
              className="seva-input"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAshramModalOpen(false)}
              className="rounded-xl border border-[#EADFCB] px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#D95F02] px-4 py-2 text-sm font-bold text-white"
            >
              Create Ashram
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
