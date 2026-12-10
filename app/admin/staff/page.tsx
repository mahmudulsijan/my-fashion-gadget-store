"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  UserCog,
  Plus,
  KeyRound,
  ShieldCheck,
  Activity,
  LogOut,
  Eye,
  EyeOff,
  RefreshCw,
  ArrowLeft,
  Sun,
  Moon,
  CheckCircle2,
  Search,
  Trash2,
} from "lucide-react";

type StaffPermissionKey =
  | "orders"
  | "courier"
  | "products"
  | "customers"
  | "users"
  | "subscribers"
  | "reviews"
  | "settings";

interface StaffAccountItem {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  active: boolean;
  hasPassword?: boolean;
  passwordUpdatedAt?: string;
  lastActiveAt?: string;
  permissions: Record<StaffPermissionKey, boolean>;
}

interface StaffActivityLogItem {
  id: string;
  type: string;
  actor: string;
  role?: string;
  detail: string;
  timestamp: string;
}

const BRAND_NAME = "MAVÉRON";
const BRAND_TAGLINE = "Everyday Fashion & Tech";
const LOGO_SRC = "/images/maveron-logo.png";
const STAFFS_STORAGE_KEY = "fg_admin_staff_accounts";
const ACTIVITY_STORAGE_KEY = "fg_admin_activity_timeline";

const STAFF_PERMISSION_LABELS: { key: StaffPermissionKey; label: string }[] = [
  { key: "orders", label: "Orders & TrxID" },
  { key: "courier", label: "Courier Control" },
  { key: "products", label: "Products & Stock" },
  { key: "customers", label: "Customers" },
  { key: "users", label: "Users Activity" },
  { key: "subscribers", label: "Subscribers Mail" },
  { key: "reviews", label: "Reviews" },
  { key: "settings", label: "Settings" },
];

const DEFAULT_PERMISSIONS: Record<StaffPermissionKey, boolean> = {
  orders: true,
  courier: true,
  products: true,
  customers: false,
  users: false,
  subscribers: false,
  reviews: true,
  settings: false,
};

const DEFAULT_STAFFS: StaffAccountItem[] = [
  {
    id: "staff-default-1",
    name: "Order & Dispatch Staff",
    email: "dispatch.maveron@gmail.com",
    roleTitle: "Order & Courier Executive",
    active: true,
    hasPassword: true,
    lastActiveAt: new Date().toISOString(),
    permissions: { ...DEFAULT_PERMISSIONS },
  },
];

function normalizePermissions(
  raw?: Partial<Record<StaffPermissionKey, unknown>>
): Record<StaffPermissionKey, boolean> {
  return {
    orders: Boolean(raw?.orders ?? DEFAULT_PERMISSIONS.orders),
    courier: Boolean(raw?.courier ?? DEFAULT_PERMISSIONS.courier),
    products: Boolean(raw?.products ?? DEFAULT_PERMISSIONS.products),
    customers: Boolean(raw?.customers ?? DEFAULT_PERMISSIONS.customers),
    users: Boolean(raw?.users ?? DEFAULT_PERMISSIONS.users),
    subscribers: Boolean(raw?.subscribers ?? DEFAULT_PERMISSIONS.subscribers),
    reviews: Boolean(raw?.reviews ?? DEFAULT_PERMISSIONS.reviews),
    settings: Boolean(raw?.settings ?? DEFAULT_PERMISSIONS.settings),
  };
}

function normalizeStaffList(rawList: unknown[]): StaffAccountItem[] {
  return rawList
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object")
    )
    .map((item, idx) => ({
      id: String(item.id || `staff-${idx + 1}`),
      name: String(item.name || "Staff Member"),
      email: String(item.email || "").trim().toLowerCase(),
      roleTitle: String(item.roleTitle || "Store Staff"),
      active: item.active !== false,
      hasPassword: item.hasPassword !== false,
      passwordUpdatedAt:
        typeof item.passwordUpdatedAt === "string"
          ? item.passwordUpdatedAt
          : undefined,
      lastActiveAt:
        typeof item.lastActiveAt === "string" ? item.lastActiveAt : undefined,
      permissions: normalizePermissions(
        item.permissions as Partial<Record<StaffPermissionKey, unknown>>
      ),
    }));
}

async function safeParseJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return { success: false, message: text };
  }
}

function formatDateTimeBD(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AdminStaffPage() {
  const [isDay, setIsDay] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);
  const [sessionRole, setSessionRole] = useState<"admin" | "staff">("staff");
  const [sessionEmail, setSessionEmail] = useState("");
  const [sessionName, setSessionName] = useState("Staff Member");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [staffs, setStaffs] = useState<StaffAccountItem[]>(DEFAULT_STAFFS);
  const [logs, setLogs] = useState<StaffActivityLogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Create Staff Form
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRoleTitle, setNewRoleTitle] = useState("Order & Courier Executive");
  const [creatingStaff, setCreatingStaff] = useState(false);

  // Password Change Inputs per Staff ID
  const [passwordInputs, setPasswordInputs] = useState<Record<string, string>>(
    {}
  );
  const [visibleRowPassIds, setVisibleRowPassIds] = useState<
    Record<string, boolean>
  >({});
  const [savingPasswordId, setSavingPasswordId] = useState<string | null>(null);
  const [deletingStaffId, setDeletingStaffId] = useState<string | null>(null);

  // Self Password Change (for logged-in staff)
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [nextSelfPasswordInput, setNextSelfPasswordInput] = useState("");
  const [changingSelfPass, setChangingSelfPass] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const persistStaffsLocal = useCallback((list: StaffAccountItem[]) => {
    try {
      localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }, []);

  const persistLogsLocal = useCallback((list: StaffActivityLogItem[]) => {
    try {
      localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }, []);

  const recordAudit = useCallback(
    (detail: string, actor = sessionName, role = sessionRole) => {
      const entry: StaffActivityLogItem = {
        id: `staff-act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "Audit",
        actor,
        role,
        detail,
        timestamp: new Date().toISOString(),
      };
      setLogs((prev) => {
        const next = [entry, ...prev].slice(0, 120);
        persistLogsLocal(next);
        return next;
      });
      void fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(entry),
      }).catch(() => {});
    },
    [persistLogsLocal, sessionName, sessionRole]
  );

  const loadStaffData = useCallback(async () => {
    try {
      const rawLocal = localStorage.getItem(STAFFS_STORAGE_KEY);
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setStaffs(normalizeStaffList(parsed));
        }
      }
      const rawLogs = localStorage.getItem(ACTIVITY_STORAGE_KEY);
      if (rawLogs) {
        const parsedLogs = JSON.parse(rawLogs);
        if (Array.isArray(parsedLogs)) {
          setLogs(parsedLogs as StaffActivityLogItem[]);
        }
      }
    } catch {
      // ignore
    }

    try {
      const [stRes, actRes] = await Promise.all([
        fetch(`/api/staffs?t=${Date.now()}`, {
          cache: "no-store",
          credentials: "include",
        }),
        fetch(`/api/activity?t=${Date.now()}`, {
          cache: "no-store",
          credentials: "include",
        }),
      ]);

      if (stRes.ok) {
        const stData = await safeParseJson(stRes);
        if (stData.success && Array.isArray(stData.staffs)) {
          const normalized = normalizeStaffList(stData.staffs);
          if (normalized.length > 0) {
            setStaffs(normalized);
            persistStaffsLocal(normalized);
          }
        }
      }

      if (actRes.ok) {
        const actData = await safeParseJson(actRes);
        if (actData.success && Array.isArray(actData.logs)) {
          const nextLogs = actData.logs as StaffActivityLogItem[];
          setLogs(nextLogs);
          persistLogsLocal(nextLogs);
        }
      }
    } catch {
      // ignore
    }
  }, [persistLogsLocal, persistStaffsLocal]);

  useEffect(() => {
    let authed = false;
    try {
      authed = sessionStorage.getItem("admin_authed") === "true";
      const savedRole = sessionStorage.getItem("admin_session_role");
      const savedEmail = sessionStorage.getItem("admin_session_email");
      const savedName = sessionStorage.getItem("admin_session_name");
      if (savedRole === "admin" || savedRole === "staff") {
        setSessionRole(savedRole);
      }
      if (savedEmail) setSessionEmail(savedEmail);
      if (savedName) setSessionName(savedName);
    } catch {
      authed = false;
    }
    setIsAuthed(authed);
    setAuthChecked(true);
    if (authed) {
      void loadStaffData();
    }
  }, [loadStaffData]);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...(loginEmail.trim()
            ? { email: loginEmail.trim().toLowerCase() }
            : {}),
          password: loginPassword,
        }),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        setAuthError(String(data.message || "ভুল ইমেইল বা পাসওয়ার্ড!"));
        return;
      }

      const role: "admin" | "staff" =
        data.role === "admin" ? "admin" : "staff";
      const email = String(data.email || loginEmail || "")
        .trim()
        .toLowerCase();
      const name = String(
        data.name ||
          (role === "admin"
            ? "Store Owner"
            : email
            ? email.split("@")[0]
            : "Staff Member")
      );

      setSessionRole(role);
      setSessionEmail(email);
      setSessionName(name);
      setIsAuthed(true);
      setLoginPassword("");

      try {
        sessionStorage.setItem("admin_authed", "true");
        sessionStorage.setItem("admin_session_role", role);
        sessionStorage.setItem("admin_session_email", email);
        sessionStorage.setItem("admin_session_name", name);
      } catch {
        // ignore
      }

      await loadStaffData();
      recordAudit(
        `Signed in via Staff Portal (${role.toUpperCase()}${
          email ? ` • ${email}` : ""
        })`,
        name,
        role
      );
      showToast("লগইন সফল হয়েছে");
    } catch {
      setAuthError("লগইন করতে সমস্যা হয়েছে");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    recordAudit("Logged out from Staff Portal");
    try {
      await fetch("/api/admin/login", {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // ignore
    }
    try {
      sessionStorage.removeItem("admin_authed");
      sessionStorage.removeItem("admin_session_role");
      sessionStorage.removeItem("admin_session_email");
      sessionStorage.removeItem("admin_session_name");
    } catch {
      // ignore
    }
    setIsAuthed(false);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!newName.trim() || !cleanEmail) {
      showToast("স্টাফের নাম ও ইমেইল দিন");
      return;
    }
    if (newPassword.length < 6) {
      showToast("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে");
      return;
    }

    setCreatingStaff(true);
    try {
      const payload: StaffAccountItem & { password: string } = {
        id: `staff-${Date.now()}`,
        name: newName.trim(),
        email: cleanEmail,
        roleTitle: newRoleTitle.trim() || "Store Staff",
        password: newPassword,
        active: true,
        hasPassword: true,
        passwordUpdatedAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        permissions: { ...DEFAULT_PERMISSIONS },
      };

      const res = await fetch("/api/staffs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "স্টাফ তৈরি করা যায়নি"));
        return;
      }

      if (Array.isArray(data.staffs) && data.staffs.length > 0) {
        const normalized = normalizeStaffList(data.staffs);
        setStaffs(normalized);
        persistStaffsLocal(normalized);
      } else {
        setStaffs((prev) => {
          const { password: _omit, ...safeItem } = payload;
          const next = [safeItem, ...prev];
          persistStaffsLocal(next);
          return next;
        });
      }

      setNewName("");
      setNewEmail("");
      setNewPassword("");
      recordAudit(
        `Created staff "${payload.name}" (${payload.email}) with login password`
      );
      showToast(`নতুন স্টাফ "${payload.name}" ও পাসওয়ার্ড সেট হয়েছে`);
    } catch {
      showToast("স্টাফ তৈরি করতে সমস্যা হয়েছে");
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleUpdateStaffPassword = async (staffItem: StaffAccountItem) => {
    const nextPass = (passwordInputs[staffItem.id] || "").trim();
    if (nextPass.length < 6) {
      showToast("নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে");
      return;
    }

    setSavingPasswordId(staffItem.id);
    try {
      const res = await fetch("/api/staffs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: staffItem.id,
          email: staffItem.email,
          password: nextPass,
        }),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "পাসওয়ার্ড আপডেট হয়নি"));
        return;
      }

      if (Array.isArray(data.staffs) && data.staffs.length > 0) {
        const normalized = normalizeStaffList(data.staffs);
        setStaffs(normalized);
        persistStaffsLocal(normalized);
      } else {
        setStaffs((prev) => {
          const next = prev.map((s) =>
            s.id === staffItem.id
              ? {
                  ...s,
                  hasPassword: true,
                  passwordUpdatedAt: new Date().toISOString(),
                }
              : s
          );
          persistStaffsLocal(next);
          return next;
        });
      }

      setPasswordInputs((prev) => ({ ...prev, [staffItem.id]: "" }));
      recordAudit(
        `Changed password for staff "${staffItem.name}" (${staffItem.email})`
      );
      showToast(`${staffItem.name}-এর পাসওয়ার্ড পরিবর্তন হয়েছে`);
    } catch {
      showToast("পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে");
    } finally {
      setSavingPasswordId(null);
    }
  };

  const handleSelfPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nextSelfPasswordInput.trim().length < 6) {
      showToast("নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে");
      return;
    }
    setChangingSelfPass(true);
    try {
      const res = await fetch("/api/staffs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: sessionEmail || undefined,
          currentPassword: currentPasswordInput || undefined,
          password: nextSelfPasswordInput.trim(),
        }),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি"));
        return;
      }
      setCurrentPasswordInput("");
      setNextSelfPasswordInput("");
      recordAudit(
        `Changed own login password (${sessionEmail || sessionName})`
      );
      showToast("আপনার লগইন পাসওয়ার্ড পরিবর্তন হয়েছে");
      await loadStaffData();
    } catch {
      showToast("পাসওয়ার্ড পরিবর্তনে সমস্যা হয়েছে");
    } finally {
      setChangingSelfPass(false);
    }
  };

  const handleTogglePermission = async (
    staffId: string,
    permKey: StaffPermissionKey
  ) => {
    const target = staffs.find((s) => s.id === staffId);
    if (!target) return;

    const updatedPermissions: Record<StaffPermissionKey, boolean> = {
      ...target.permissions,
      [permKey]: !target.permissions[permKey],
    };

    setStaffs((prev) => {
      const next = prev.map((s) =>
        s.id === staffId ? { ...s, permissions: updatedPermissions } : s
      );
      persistStaffsLocal(next);
      return next;
    });

    try {
      const res = await fetch("/api/staffs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: staffId,
          permissions: updatedPermissions,
        }),
      });
      const data = await safeParseJson(res);
      if (res.ok && data.success && Array.isArray(data.staffs)) {
        const normalized = normalizeStaffList(data.staffs);
        setStaffs(normalized);
        persistStaffsLocal(normalized);
      }
    } catch {
      // ignore
    }

    recordAudit(
      `Toggled ${permKey.toUpperCase()} permission for "${target.name}"`
    );
    showToast(`${target.name} পারমিশন আপডেট হয়েছে`);
  };

  const handleToggleActive = async (staffItem: StaffAccountItem) => {
    const nextActive = !staffItem.active;
    setStaffs((prev) => {
      const next = prev.map((s) =>
        s.id === staffItem.id ? { ...s, active: nextActive } : s
      );
      persistStaffsLocal(next);
      return next;
    });
    try {
      const res = await fetch("/api/staffs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: staffItem.id, active: nextActive }),
      });
      const data = await safeParseJson(res);
      if (res.ok && data.success && Array.isArray(data.staffs)) {
        const normalized = normalizeStaffList(data.staffs);
        setStaffs(normalized);
        persistStaffsLocal(normalized);
      }
    } catch {
      // ignore
    }
    recordAudit(
      `Set staff "${staffItem.name}" status to ${
        nextActive ? "Active" : "Suspended"
      }`
    );
    showToast(
      `${staffItem.name} এখন ${nextActive ? "Active" : "Suspended"}`
    );
  };

  const handleDeleteStaff = async (staffItem: StaffAccountItem) => {
    const confirmed = window.confirm(
      `"${staffItem.name}" (${staffItem.email}) স্টাফ অ্যাকাউন্টটি ডিলিট করতে চান?`
    );
    if (!confirmed) return;

    setDeletingStaffId(staffItem.id);
    try {
      const res = await fetch(
        `/api/staffs?id=${encodeURIComponent(
          staffItem.id
        )}&email=${encodeURIComponent(staffItem.email)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = await safeParseJson(res);

      if (Array.isArray(data.staffs)) {
        const normalized = normalizeStaffList(data.staffs);
        setStaffs(normalized);
        persistStaffsLocal(normalized);
      } else {
        setStaffs((prev) => {
          const next = prev.filter((s) => s.id !== staffItem.id);
          persistStaffsLocal(next);
          return next;
        });
      }

      recordAudit(`Removed staff account "${staffItem.name}" (${staffItem.email})`);
      showToast(`${staffItem.name} রিমুভ করা হয়েছে`);
    } catch {
      showToast("স্টাফ রিমুভ করতে সমস্যা হয়েছে");
    } finally {
      setDeletingStaffId(null);
    }
  };

  const filteredStaffs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return staffs;
    return staffs.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.roleTitle.toLowerCase().includes(q)
    );
  }, [staffs, searchQuery]);

  const ui = useMemo(() => {
    if (isDay) {
      return {
        page: "bg-[#F4F5F7] text-slate-800",
        card: "bg-white border-slate-200",
        sub: "bg-slate-50 border-slate-200",
        input:
          "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-600",
        btnPrimary: "bg-slate-900 hover:bg-slate-800 text-white font-semibold",
        btnSec:
          "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 font-semibold",
        muted: "text-slate-500",
        heading: "text-slate-900",
      };
    }
    return {
      page: "bg-[#0B0C0E] text-zinc-200",
      card: "bg-[#13151A] border-zinc-800/80",
      sub: "bg-[#181B21] border-zinc-800/70",
      input:
        "bg-[#181B21] border-zinc-700/80 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400",
      btnPrimary: "bg-zinc-100 hover:bg-white text-zinc-950 font-semibold",
      btnSec:
        "bg-[#181B21] hover:bg-zinc-800 text-zinc-200 border-zinc-700/80 font-semibold",
      muted: "text-zinc-400",
      heading: "text-zinc-100",
    };
  }, [isDay]);

  if (!authChecked) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-4 ${ui.page}`}
      >
        <div className={`flex items-center gap-2 text-sm ${ui.muted}`}>
          <RefreshCw className="w-4 h-4 animate-spin" />
          <span>Loading {BRAND_NAME} Staff Portal...</span>
        </div>
      </div>
    );
  }

  if (!isAuthed) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-4 ${ui.page}`}
      >
        <form
          onSubmit={handleStaffLogin}
          className={`border p-6 sm:p-8 rounded-3xl shadow-lg w-full max-w-md space-y-5 ${ui.card}`}
        >
          <div className="flex items-center justify-between border-b border-zinc-800/60 pb-4">
            <div className="flex items-center gap-3">
              <img
                src={LOGO_SRC}
                alt={BRAND_NAME}
                className="w-10 h-10 rounded-xl object-contain p-1 border border-zinc-700/70"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div>
                <p
                  className={`text-[10px] font-semibold uppercase tracking-widest ${ui.muted}`}
                >
                  {BRAND_TAGLINE}
                </p>
                <h1 className={`text-lg font-bold ${ui.heading}`}>
                  {BRAND_NAME} Staff &amp; Admin Login
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDay((d) => !d)}
              className={`p-2 rounded-xl border cursor-pointer ${ui.btnSec}`}
            >
              {isDay ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-300" />
              )}
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium">
              Staff Email (Optional for Admin)
            </label>
            <input
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="dispatch.maveron@gmail.com"
              className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.input}`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium">Password *</label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter staff or admin password"
                className={`w-full border rounded-xl px-3.5 py-2.5 pr-10 text-sm outline-none ${ui.input}`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer ${ui.muted}`}
              >
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {authError && (
            <div className="text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-rose-800/60 bg-rose-950/50 text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className={`w-full py-3 rounded-xl text-sm cursor-pointer disabled:opacity-50 ${ui.btnPrimary}`}
          >
            {authLoading ? "Signing in..." : "Login to Staff Portal"}
          </button>

          <div
            className={`pt-3 border-t border-zinc-800/60 flex items-center justify-between text-xs ${ui.muted}`}
          >
            <Link href="/admin" className="hover:underline">
              ← Back to Main Admin
            </Link>
            <Link href="/" className="hover:underline">
              Live Store →
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col ${ui.page}`}>
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-zinc-900 text-zinc-100 border border-zinc-700 shadow-lg">
          {toastMsg}
        </div>
      )}

      <header
        className={`sticky top-0 z-20 border-b border-zinc-800/80 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 ${ui.card}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs ${ui.btnSec}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Admin
          </Link>
          <div className="truncate">
            <h1
              className={`text-base sm:text-lg font-bold truncate ${ui.heading}`}
            >
              {BRAND_NAME} Staff Management &amp; Passwords
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadStaffData()}
            className={`p-2 rounded-xl border cursor-pointer ${ui.btnSec}`}
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsDay((d) => !d)}
            className={`p-2 rounded-xl border cursor-pointer ${ui.btnSec}`}
            title="Toggle theme"
          >
            {isDay ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300" />
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-800/60 bg-rose-950/50 text-rose-300 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Staff Account (Email + Password) */}
          <form
            onSubmit={handleCreateStaff}
            className={`lg:col-span-4 border rounded-2xl p-5 space-y-3 h-fit ${ui.card}`}
          >
            <h2
              className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.heading}`}
            >
              <Plus className="w-4 h-4" />
              Add New Staff Account
            </h2>
            <p className={`text-xs ${ui.muted}`}>
              স্টাফের ইমেইল ও পাসওয়ার্ড দিয়ে নতুন অ্যাকাউন্ট তৈরি করুন।
            </p>

            <input
              type="text"
              required
              placeholder="Staff Full Name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.input}`}
            />

            <input
              type="email"
              required
              placeholder="staff@maveron.store *"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.input}`}
            />

            <div className="relative">
              <input
                type={showNewPass ? "text" : "password"}
                required
                minLength={6}
                placeholder="Login Password (min 6 chars) *"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2 pr-10 text-sm outline-none ${ui.input}`}
              />
              <button
                type="button"
                onClick={() => setShowNewPass((v) => !v)}
                className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer ${ui.muted}`}
              >
                {showNewPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <input
              type="text"
              placeholder="Role Title (e.g. Order & Courier Staff)"
              value={newRoleTitle}
              onChange={(e) => setNewRoleTitle(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.input}`}
            />

            <button
              type="submit"
              disabled={creatingStaff}
              className={`w-full py-2.5 rounded-xl text-sm cursor-pointer disabled:opacity-50 ${ui.btnPrimary}`}
            >
              {creatingStaff ? "Creating..." : "Create Staff & Password"}
            </button>
          </form>

          {/* Staff List + Password Reset + Permissions */}
          <div
            className={`lg:col-span-8 border rounded-2xl p-5 space-y-4 ${ui.card}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2
                  className={`text-lg font-bold flex items-center gap-2 ${ui.heading}`}
                >
                  <UserCog className="w-5 h-5" />
                  Staff Accounts &amp; Password Control ({filteredStaffs.length})
                </h2>
                <p className={`text-xs ${ui.muted}`}>
                  যেকোনো স্টাফের পাসওয়ার্ড পরিবর্তন বা পারমিশন আপডেট করুন।
                </p>
              </div>

              <div
                className={`flex items-center border rounded-xl px-3 py-1.5 ${ui.input}`}
              >
                <Search className={`w-4 h-4 mr-2 ${ui.muted}`} />
                <input
                  type="text"
                  placeholder="Search staff name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-xs outline-none w-44"
                />
              </div>
            </div>

            <div className="space-y-3.5">
              {filteredStaffs.map((st) => {
                const draftPass = passwordInputs[st.id] || "";
                const isSavingThis = savingPasswordId === st.id;
                const isDeletingThis = deletingStaffId === st.id;
                const showRowPass = Boolean(visibleRowPassIds[st.id]);

                return (
                  <div
                    key={st.id}
                    className={`border rounded-2xl p-4 space-y-3 ${ui.sub}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-bold text-sm ${ui.heading}`}>
                            {st.name}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              st.active
                                ? "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                            }`}
                          >
                            {st.active ? "Active" : "Suspended"}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${ui.btnSec}`}
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            {st.hasPassword !== false
                              ? "Password Configured"
                              : "No Password"}
                          </span>
                        </div>
                        <p className={`text-xs mt-0.5 ${ui.muted}`}>
                          {st.roleTitle} •{" "}
                          <span className="font-mono">{st.email}</span>
                          {st.passwordUpdatedAt
                            ? ` • Updated: ${formatDateTimeBD(
                                st.passwordUpdatedAt
                              )}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(st)}
                          className={`px-3 py-1.5 rounded-xl border text-xs cursor-pointer ${ui.btnSec}`}
                        >
                          {st.active ? "Suspend" : "Activate"}
                        </button>
                        <button
                          type="button"
                          disabled={isDeletingThis}
                          onClick={() => void handleDeleteStaff(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-800/60 bg-rose-950/50 text-rose-300 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          title="Delete staff"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Change Password Row */}
                    <div className="pt-2.5 border-t border-zinc-800/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${ui.muted}`}
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Change Password:
                      </span>
                      <div className="relative flex-1">
                        <input
                          type={showRowPass ? "text" : "password"}
                          minLength={6}
                          placeholder="New password (min 6 chars)"
                          value={draftPass}
                          onChange={(e) =>
                            setPasswordInputs((prev) => ({
                              ...prev,
                              [st.id]: e.target.value,
                            }))
                          }
                          className={`w-full border rounded-xl px-3 py-1.5 pr-9 text-xs outline-none ${ui.input}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleRowPassIds((prev) => ({
                              ...prev,
                              [st.id]: !prev[st.id],
                            }))
                          }
                          className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${ui.muted}`}
                        >
                          {showRowPass ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={isSavingThis}
                        onClick={() => void handleUpdateStaffPassword(st)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs cursor-pointer disabled:opacity-50 shrink-0 ${ui.btnPrimary}`}
                      >
                        {isSavingThis ? "Saving..." : "Change Password"}
                      </button>
                    </div>

                    {/* Permissions Toggles */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {STAFF_PERMISSION_LABELS.map((perm) => {
                        const allowed = Boolean(st.permissions?.[perm.key]);
                        return (
                          <button
                            key={perm.key}
                            type="button"
                            onClick={() =>
                              void handleTogglePermission(st.id, perm.key)
                            }
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-xl border cursor-pointer ${
                              allowed
                                ? "bg-zinc-100 text-zinc-950 border-zinc-100"
                                : ui.btnSec
                            }`}
                          >
                            <ShieldCheck className="w-3 h-3" />
                            {perm.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Own Password Change Box for Logged-In Staff */}
        <form
          onSubmit={handleSelfPasswordChange}
          className={`border rounded-2xl p-5 space-y-3 max-w-2xl ${ui.card}`}
        >
          <h3
            className={`text-base font-bold flex items-center gap-2 ${ui.heading}`}
          >
            <KeyRound className="w-4 h-4" />
            Change My Password ({sessionEmail || sessionName})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              placeholder="Current Password (if required)"
              value={currentPasswordInput}
              onChange={(e) => setCurrentPasswordInput(e.target.value)}
              className={`border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.input}`}
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (min 6 chars) *"
              value={nextSelfPasswordInput}
              onChange={(e) => setNextSelfPasswordInput(e.target.value)}
              className={`border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.input}`}
            />
          </div>
          <button
            type="submit"
            disabled={changingSelfPass}
            className={`px-5 py-2 rounded-xl text-xs cursor-pointer disabled:opacity-50 ${ui.btnPrimary}`}
          >
            {changingSelfPass ? "Updating..." : "Update My Password"}
          </button>
        </form>

        {/* Audit Logs */}
        <div className={`border rounded-2xl p-5 space-y-3 ${ui.card}`}>
          <h3
            className={`text-base font-bold flex items-center gap-2 ${ui.heading}`}
          >
            <Activity className="w-4 h-4" />
            Staff &amp; Password Audit Trail ({logs.length})
          </h3>
          {logs.length === 0 ? (
            <p className={`text-xs py-4 ${ui.muted}`}>কোনো লগ পাওয়া যায়নি।</p>
          ) : (
            <div className="divide-y divide-zinc-800/60">
              {logs.slice(0, 15).map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                >
                  <div>
                    <span className={`font-bold ${ui.heading}`}>
                      {item.actor}
                    </span>{" "}
                    <span className={ui.muted}>— {item.detail}</span>
                  </div>
                  <span className={`font-mono ${ui.muted}`}>
                    {formatDateTimeBD(item.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}