import { NextRequest, NextResponse } from "next/server";
import { hasAdminAccess } from "@/app/lib/adminAuth";
import {
  readStaffsFromDisk,
  type StaffPermissionKey,
  type StaffAccountRecord,
} from "@/app/api/staffs/route";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

const PERMISSION_KEYS: StaffPermissionKey[] = [
  "orders",
  "courier",
  "products",
  "customers",
  "users",
  "subscribers",
  "reviews",
  "settings",
];

function extractAllowedSections(
  permissions: Record<StaffPermissionKey, boolean>
): string[] {
  return PERMISSION_KEYS.filter((key) => Boolean(permissions[key]));
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!hasAdminAccess(req, ["admin"])) {
    return NextResponse.json(
      { success: false, message: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const targetId = decodeURIComponent(String(id || "")).trim();
    const body = await req.json().catch(() => ({}));

    const existing = await readStaffsFromDisk();
    const matched = existing.find(
      (s) => s.id === targetId || s.email.toLowerCase() === targetId.toLowerCase()
    );

    if (!matched) {
      return NextResponse.json(
        { success: false, message: "Staff account not found" },
        { status: 404 }
      );
    }

    const nextPermissions: Record<StaffPermissionKey, boolean> = {
      ...matched.permissions,
    };

    if (body?.permissions && typeof body.permissions === "object") {
      for (const key of PERMISSION_KEYS) {
        if (typeof body.permissions[key] === "boolean") {
          nextPermissions[key] = body.permissions[key];
        }
      }
    }

    if (Array.isArray(body?.allowedSections)) {
      const allowedSet = new Set(
        body.allowedSections
          .filter((item: unknown): item is string => typeof item === "string")
          .map((s: string) => s.trim().toLowerCase())
      );

      for (const key of PERMISSION_KEYS) {
        nextPermissions[key] = allowedSet.has(key);
      }
    }

    const updatedStaff: StaffAccountRecord = {
      ...matched,
      permissions: nextPermissions,
      lastActiveAt: new Date().toISOString(),
    };

    const updatedList = existing.map((s) =>
      s.id === matched.id ? updatedStaff : s
    );

    // app/api/staffs/route.ts-এর DB/Disk/Memory persist লজিকের সাথে সামঞ্জস্য রেখে আপডেট
    if (process.env.MONGODB_URI && mongoose.connection.readyState === 1) {
      await mongoose.connection.collection("staffaccounts").updateOne(
        { id: matched.id },
        { $set: { permissions: nextPermissions, lastActiveAt: updatedStaff.lastActiveAt } }
      );
    }

    const { promises as fs } from "fs";
    const path = await import("path");
    const dataDir = path.join(process.cwd(), ".data");
    const staffsFile = path.join(dataDir, "staff-accounts.json");

    const globalForStaffs = globalThis as typeof globalThis & {
      __maveronStaffMemoryStore?: { staffs: StaffAccountRecord[] };
    };
    if (globalForStaffs.__maveronStaffMemoryStore) {
      globalForStaffs.__maveronStaffMemoryStore.staffs = updatedList;
    }

    try {
      await fs.mkdir(dataDir, { recursive: true });
      await fs.writeFile(staffsFile, JSON.stringify(updatedList, null, 2), "utf8");
    } catch {
      // ignore if read-only fs
    }

    return NextResponse.json({
      success: true,
      staffId: updatedStaff.id,
      permissions: updatedStaff.permissions,
      allowedSections: extractAllowedSections(updatedStaff.permissions),
    });
  } catch (error) {
    console.error("PATCH /api/staffs/[id]/permissions error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to save permissions" },
      { status: 500 }
    );
  }
}