import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import mongoose, { Schema, Model } from "mongoose";
import { hasAdminAccess } from "@/app/lib/adminAuth";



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
  phone?: string;
  roleTitle: string;
  active: boolean;
  passwordHash?: string;
  passwordUpdatedAt?: string;
  accessCode?: string;
  createdAt?: string;
  lastActiveAt?: string;
  permissions: Record<StaffPermissionKey, boolean>;
}

export type PublicStaffAccount = Omit<StaffAccountRecord, "passwordHash">;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function hashStaffPassword(password: string): string {
  const clean = String(password || "");
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(clean, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyStaffPassword(
  inputPassword: string,
  storedHash?: string
): boolean {
  if (!inputPassword || !storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  const derivedBuf = crypto.scryptSync(inputPassword, salt, 64);
  const originalBuf = Buffer.from(originalHex, "hex");
  if (derivedBuf.length !== originalBuf.length) return false;

  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

function toPublicStaff(staff: StaffAccountRecord): PublicStaffAccount {
  const { passwordHash: _omit, ...rest } = staff;
  return {
    ...rest,
    hasPassword: Boolean(_omit),
  } as PublicStaffAccount & { hasPassword: boolean };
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

function normalizeStaffRecord(
  raw: Partial<StaffAccountRecord> & { id?: unknown; email?: unknown }
): StaffAccountRecord {
  const nowIso = new Date().toISOString();
  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim()
      : `staff-${Date.now()}`;
  const email =
    typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";

  return {
    id,
    name:
      typeof raw.name === "string" && raw.name.trim()
        ? raw.name.trim()
        : "Store Staff",
    email,
    ...(typeof raw.phone === "string" && raw.phone.trim()
      ? { phone: raw.phone.trim() }
      : {}),
    roleTitle:
      typeof raw.roleTitle === "string" && raw.roleTitle.trim()
        ? raw.roleTitle.trim()
        : "Store Staff",
    active: typeof raw.active === "boolean" ? raw.active : true,
    ...(typeof raw.passwordHash === "string" && raw.passwordHash
      ? { passwordHash: raw.passwordHash }
      : {}),
    ...(typeof raw.passwordUpdatedAt === "string" && raw.passwordUpdatedAt
      ? { passwordUpdatedAt: raw.passwordUpdatedAt }
      : {}),
    ...(typeof raw.accessCode === "string" && raw.accessCode.trim()
      ? { accessCode: raw.accessCode.trim() }
      : {}),
    createdAt:
      typeof raw.createdAt === "string" && raw.createdAt.trim()
        ? raw.createdAt.trim()
        : nowIso,
    lastActiveAt:
      typeof raw.lastActiveAt === "string" && raw.lastActiveAt.trim()
        ? raw.lastActiveAt.trim()
        : nowIso,
    permissions: normalizePermissions(raw.permissions),
  };
}

const DEFAULT_STAFF_RECORDS: StaffAccountRecord[] = [
  {
    id: "staff-default-1",
    name: "Order & Dispatch Staff",
    email: "dispatch.maveron@gmail.com",
    phone: "01700000000",
    roleTitle: "Order & Courier Executive",
    active: true,
    passwordHash: hashStaffPassword("Staff@1234"),
    passwordUpdatedAt: new Date().toISOString(),
    accessCode: "MAV-STAFF-01",
    createdAt: new Date().toISOString(),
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

const globalForStaffs = globalThis as typeof globalThis & {
  __maveronStaffMemoryStore?: { staffs: StaffAccountRecord[] };
};

const memoryStore: { staffs: StaffAccountRecord[] } =
  globalForStaffs.__maveronStaffMemoryStore || {
    staffs: [...DEFAULT_STAFF_RECORDS],
  };
globalForStaffs.__maveronStaffMemoryStore = memoryStore;

const StaffAccountSchema = new Schema<StaffAccountRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String },
    roleTitle: { type: String, required: true },
    active: { type: Boolean, default: true },
    passwordHash: { type: String },
    passwordUpdatedAt: { type: String },
    accessCode: { type: String },
    createdAt: { type: String },
    lastActiveAt: { type: String },
    permissions: {
      orders: { type: Boolean, default: true },
      courier: { type: Boolean, default: true },
      products: { type: Boolean, default: true },
      customers: { type: Boolean, default: false },
      users: { type: Boolean, default: false },
      subscribers: { type: Boolean, default: false },
      reviews: { type: Boolean, default: true },
      settings: { type: Boolean, default: false },
    },
  },
  { versionKey: false }
);

const StaffAccountModel: Model<StaffAccountRecord> =
  (mongoose.models.StaffAccount as Model<StaffAccountRecord>) ||
  mongoose.model<StaffAccountRecord>("StaffAccount", StaffAccountSchema);

function hasMongoUri(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
}

async function ensureMongoConnected(): Promise<boolean> {
  if (!hasMongoUri()) return false;
  try {
    if (mongoose.connection.readyState === 1) return true;
    await mongoose.connect(process.env.MONGODB_URI!.trim());
    return mongoose.connection.readyState === 1;
  } catch (err) {
    console.warn("Staffs MongoDB connect fallback:", err);
    return false;
  }
}

export async function readStaffsFromDisk(): Promise<StaffAccountRecord[]> {
  if (await ensureMongoConnected()) {
    try {
      const count = await StaffAccountModel.countDocuments();
      if (count === 0) {
        await StaffAccountModel.insertMany(DEFAULT_STAFF_RECORDS);
      }
      const docs = await StaffAccountModel.find({})
        .lean<StaffAccountRecord[]>();
      if (Array.isArray(docs) && docs.length > 0) {
        const normalizedDocs = docs.map((doc) => normalizeStaffRecord(doc));
        memoryStore.staffs = normalizedDocs;
        return normalizedDocs;
      }
    } catch (err) {
      console.warn("Staffs MongoDB read fallback:", err);
    }
  }

  try {
    const raw = await fs.readFile(STAFFS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const normalizedFile = parsed.map((item) => normalizeStaffRecord(item));
      memoryStore.staffs = normalizedFile;
      return normalizedFile;
    }
  } catch {
    // Fallback to memory store
  }

  const normalizedMemory = memoryStore.staffs.map((item) =>
    normalizeStaffRecord(item)
  );
  memoryStore.staffs = normalizedMemory;
  return normalizedMemory;
}

export async function writeStaffsToDisk(
  staffs: StaffAccountRecord[]
): Promise<void> {
  const normalizedList = staffs.map((s) => normalizeStaffRecord(s));
  memoryStore.staffs = normalizedList;

  if (await ensureMongoConnected()) {
    try {
      const ids = normalizedList.map((s) => s.id);
      await StaffAccountModel.deleteMany({ id: { $nin: ids } });
      for (const staff of normalizedList) {
        await StaffAccountModel.updateOne(
          { id: staff.id },
          { $set: staff },
          { upsert: true }
        );
      }
    } catch (err) {
      console.warn("Staffs MongoDB write fallback:", err);
    }
  }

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

export async function GET(req: NextRequest) {
  if (!hasAdminAccess(req, ["admin", "staff"])) {
    return NextResponse.json(
      { success: false, message: "Unauthorized", staffs: [] },
      { status: 401 }
    );
  }

  try {
    const staffs = await readStaffsFromDisk();
    const publicStaffs = staffs.map(toPublicStaff);
    return NextResponse.json({
      success: true,
      staffs: publicStaffs,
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
  if (!hasAdminAccess(req, ["admin"])) {
    return NextResponse.json(
      { success: false, message: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const roleTitle = String(body?.roleTitle || "Store Staff").trim();
    const phone =
      typeof body?.phone === "string" && body.phone.trim()
        ? body.phone.trim()
        : undefined;
    const accessCode =
      typeof body?.accessCode === "string" && body.accessCode.trim()
        ? body.accessCode.trim()
        : undefined;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, message: "Staff name and email are required" },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, message: "সঠিক ইমেইল ঠিকানা দিন" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Staff password must be at least 6 characters",
        },
        { status: 400 }
      );
    }

    const existing = await readStaffsFromDisk();
    const duplicateEmail = existing.some(
      (s) => s.email.trim().toLowerCase() === email
    );
    if (duplicateEmail) {
      return NextResponse.json(
        {
          success: false,
          message: "এই ইমেইল দিয়ে আগেই একটি স্টাফ অ্যাকাউন্ট রয়েছে",
        },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const newStaff: StaffAccountRecord = {
      id:
        typeof body?.id === "string" && body.id.trim()
          ? body.id.trim()
          : `staff-${Date.now()}`,
      name,
      email,
      ...(phone ? { phone } : {}),
      roleTitle,
      active: body?.active !== false,
      passwordHash: hashStaffPassword(password),
      passwordUpdatedAt: nowIso,
      ...(accessCode ? { accessCode } : {}),
      createdAt:
        typeof body?.createdAt === "string" && body.createdAt.trim()
          ? body.createdAt.trim()
          : nowIso,
      lastActiveAt: nowIso,
      permissions: normalizePermissions(body?.permissions),
    };

    const updated = [newStaff, ...existing.filter((s) => s.id !== newStaff.id)];
    await writeStaffsToDisk(updated);

    return NextResponse.json(
      {
        success: true,
        staff: toPublicStaff(newStaff),
        staffs: updated.map(toPublicStaff),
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
  if (!hasAdminAccess(req, ["admin"])) {
    return NextResponse.json(
      { success: false, message: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Staff id is required" },
        { status: 400 }
      );
    }

    const newPassword =
      typeof body?.password === "string" ? body.password : "";
    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "New password must be at least 6 characters",
        },
        { status: 400 }
      );
    }

    const nextEmail =
      typeof body?.email === "string" && body.email.trim()
        ? body.email.trim().toLowerCase()
        : undefined;

    if (nextEmail && !EMAIL_REGEX.test(nextEmail)) {
      return NextResponse.json(
        { success: false, message: "সঠিক ইমেইল ঠিকানা দিন" },
        { status: 400 }
      );
    }

    const existing = await readStaffsFromDisk();
    if (
      nextEmail &&
      existing.some(
        (s) => s.id !== id && s.email.trim().toLowerCase() === nextEmail
      )
    ) {
      return NextResponse.json(
        { success: false, message: "এই ইমেইলটি অন্য স্টাফের জন্য ব্যবহৃত হচ্ছে" },
        { status: 409 }
      );
    }

    let updatedRecord: StaffAccountRecord | null = null;
    const nowIso = new Date().toISOString();

    const updatedList = existing.map((st) => {
      if (st.id !== id) return st;
      updatedRecord = {
        ...st,
        name:
          typeof body?.name === "string" && body.name.trim()
            ? body.name.trim()
            : st.name,
        email: nextEmail || st.email,
        phone:
          typeof body?.phone === "string"
            ? body.phone.trim() || undefined
            : st.phone,
        roleTitle:
          typeof body?.roleTitle === "string" && body.roleTitle.trim()
            ? body.roleTitle.trim()
            : st.roleTitle,
        accessCode:
          typeof body?.accessCode === "string"
            ? body.accessCode.trim() || undefined
            : st.accessCode,
        active: typeof body?.active === "boolean" ? body.active : st.active,
        ...(newPassword
          ? {
              passwordHash: hashStaffPassword(newPassword),
              passwordUpdatedAt: nowIso,
            }
          : {}),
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
      staff: toPublicStaff(updatedRecord),
      staffs: updatedList.map(toPublicStaff),
    });
  } catch (err) {
    console.error("PATCH /api/staffs error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to update staff account" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!hasAdminAccess(req, ["admin"])) {
    return NextResponse.json(
      { success: false, message: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const id = String(req.nextUrl.searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Staff id is required" },
        { status: 400 }
      );
    }

    const existing = await readStaffsFromDisk();
    if (existing.length <= 1) {
      return NextResponse.json(
        { success: false, message: "At least one staff account must remain" },
        { status: 400 }
      );
    }

    const filtered = existing.filter((st) => st.id !== id);
    if (filtered.length === existing.length) {
      return NextResponse.json(
        { success: false, message: "Staff account not found" },
        { status: 404 }
      );
    }

    await writeStaffsToDisk(filtered);

    return NextResponse.json({
      success: true,
      deletedId: id,
      staffs: filtered.map(toPublicStaff),
    });
  } catch (err) {
    console.error("DELETE /api/staffs error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete staff account" },
      { status: 500 }
    );
  }
}