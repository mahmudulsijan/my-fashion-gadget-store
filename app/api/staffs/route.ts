import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export type StaffPermissionKey =
  | "orders"
  | "courier"
  | "products"
  | "customers"
  | "users"
  | "subscribers"
  | "reviews"
  | "settings";

export interface StaffAccountRecord {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  active: boolean;
  lastActiveAt?: string;
  permissions: Record<StaffPermissionKey, boolean>;
}

const DEFAULT_STAFF_RECORDS: StaffAccountRecord[] = [
  {
    id: "staff-default-1",
    name: "Order & Dispatch Staff",
    email: "dispatch.maveron@gmail.com",
    roleTitle: "Order & Courier Executive",
    active: true,
    lastActiveAt: new Date().toISOString(),
    permissions: {
      orders: true,
      courier: true,
      products: true,
      customers: false,
      users: false,
      subscribers: false,
      reviews: true,
      settings: false,
    },
  },
];

const DATA_DIR = path.join(process.cwd(), ".data");
const STAFFS_FILE = path.join(DATA_DIR, "staff-accounts.json");

const memoryStore: { staffs: StaffAccountRecord[] } = {
  staffs: [...DEFAULT_STAFF_RECORDS],
};

async function readStaffsFromDisk(): Promise<StaffAccountRecord[]> {
  try {
    const raw = await fs.readFile(STAFFS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to memory store
  }
  return memoryStore.staffs;
}

async function writeStaffsToDisk(staffs: StaffAccountRecord[]): Promise<void> {
  memoryStore.staffs = staffs;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      STAFFS_FILE,
      JSON.stringify(memoryStore.staffs, null, 2),
      "utf8"
    );
  } catch (err) {
    console.warn("Staffs disk write fallback to memory:", err);
  }
}

function normalizePermissions(
  raw?: Partial<Record<StaffPermissionKey, unknown>>
): Record<StaffPermissionKey, boolean> {
  return {
    orders: Boolean(raw?.orders ?? true),
    courier: Boolean(raw?.courier ?? true),
    products: Boolean(raw?.products ?? true),
    customers: Boolean(raw?.customers ?? false),
    users: Boolean(raw?.users ?? false),
    subscribers: Boolean(raw?.subscribers ?? false),
    reviews: Boolean(raw?.reviews ?? true),
    settings: Boolean(raw?.settings ?? false),
  };
}

export async function GET() {
  try {
    const staffs = await readStaffsFromDisk();
    return NextResponse.json({
      success: true,
      staffs,
    });
  } catch (err) {
    console.error("GET /api/staffs error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load staff accounts", staffs: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const roleTitle = String(body?.roleTitle || "Store Staff").trim();

    if (!name || !email) {
      return NextResponse.json(
        { success: false, message: "Staff name and email are required" },
        { status: 400 }
      );
    }

    const newStaff: StaffAccountRecord = {
      id:
        typeof body?.id === "string" && body.id.trim()
          ? body.id.trim()
          : `staff-${Date.now()}`,
      name,
      email,
      roleTitle,
      active: body?.active !== false,
      lastActiveAt: new Date().toISOString(),
      permissions: normalizePermissions(body?.permissions),
    };

    const existing = await readStaffsFromDisk();
    const updated = [newStaff, ...existing];
    await writeStaffsToDisk(updated);

    return NextResponse.json(
      {
        success: true,
        staff: newStaff,
        staffs: updated,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/staffs error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to create staff profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Staff id is required" },
        { status: 400 }
      );
    }

    const existing = await readStaffsFromDisk();
    let updatedRecord: StaffAccountRecord | null = null;

    const updatedList = existing.map((st) => {
      if (st.id !== id) return st;
      updatedRecord = {
        ...st,
        name:
          typeof body?.name === "string" && body.name.trim()
            ? body.name.trim()
            : st.name,
        email:
          typeof body?.email === "string" && body.email.trim()
            ? body.email.trim().toLowerCase()
            : st.email,
        roleTitle:
          typeof body?.roleTitle === "string" && body.roleTitle.trim()
            ? body.roleTitle.trim()
            : st.roleTitle,
        active: typeof body?.active === "boolean" ? body.active : st.active,
        permissions: body?.permissions
          ? normalizePermissions(body.permissions)
          : st.permissions,
      };
      return updatedRecord;
    });

    if (!updatedRecord) {
      return NextResponse.json(
        { success: false, message: "Staff account not found" },
        { status: 404 }
      );
    }

    await writeStaffsToDisk(updatedList);

    return NextResponse.json({
      success: true,
      staff: updatedRecord,
      staffs: updatedList,
    });
  } catch (err) {
    console.error("PATCH /api/staffs error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to update staff account" },
      { status: 500 }
    );
  }
}