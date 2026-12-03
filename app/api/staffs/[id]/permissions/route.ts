import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { hasAdminAccess } from "@/app/lib/adminAuth";
import { connectDB } from "@/app/lib/mongodb";
import {
  readStaffsFromDisk,
  type StaffPermissionKey,
  type StaffAccountRecord,
} from "@/app/api/staffs/route";

const ALL_PERMISSION_KEYS: StaffPermissionKey[] = [
  "dashboard",
  "sales",
  "orders",
  "courier",
  "products",
  "coupons",
  "customers",
  "users",
  "subscribers",
  "reviews",
  "staffs",
  "timeline",
  "settings",
] as StaffPermissionKey[];

function extractAllowedSections(
  permissions: Partial<Record<StaffPermissionKey, boolean>>
): string[] {
  return ALL_PERMISSION_KEYS.filter((key) => Boolean(permissions[key]));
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
      (s) =>
        String(s.id) === targetId ||
        String((s as StaffAccountRecord & { _id?: string })._id || "") ===
          targetId ||
        s.email.toLowerCase() === targetId.toLowerCase()
    );

    if (!matched) {
      return NextResponse.json(
        { success: false, message: "Staff account not found" },
        { status: 404 }
      );
    }

    const nextPermissions = {
      ...(matched.permissions || {}),
    } as Record<StaffPermissionKey, boolean>;

    if (body?.permissions && typeof body.permissions === "object") {
      for (const key of ALL_PERMISSION_KEYS) {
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

      for (const key of ALL_PERMISSION_KEYS) {
        nextPermissions[key] = allowedSet.has(key.toLowerCase());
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

    if (process.env.MONGODB_URI) {
      try {
        await connectDB();
        if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
          await mongoose.connection.db
            .collection("staffaccounts")
            .updateOne(
              { $or: [{ id: matched.id }, { email: matched.email.toLowerCase() }] },
              {
                $set: {
                  permissions: nextPermissions,
                  lastActiveAt: updatedStaff.lastActiveAt,
                },
              }
            );
        }
      } catch {
        // fallback to memory/disk if DB is unavailable
      }
    }

    const { promises: fs } = await import("fs");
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
      await fs.writeFile(
        staffsFile,
        JSON.stringify(updatedList, null, 2),
        "utf8"
      );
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