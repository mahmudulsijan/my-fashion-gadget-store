import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import mongoose, { Schema, Model } from "mongoose";
// আপনার প্রজেক্টের DB কানেকশন ফাইল অনুযায়ী পাথ ঠিক করে নিন:
// import { connectDB } from "@/app/lib/mongodb";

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

export interface PublicStaffAccount
  extends Omit<StaffAccountRecord, "passwordHash"> {
  hasPassword: boolean;
}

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

export function toPublicStaff(staff: StaffAccountRecord): PublicStaffAccount {
  const { passwordHash, ...rest } = staff;
  return {
    ...rest,
    hasPassword: Boolean(passwordHash),
  };
}

export function normalizePermissions(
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

const SEED_TIMESTAMP = "2026-01-01T00:00:00.000Z";
const initialSeedPassword =
  (process.env.DEFAULT_STAFF_PASSWORD || "").trim() || "Staff@1234";

const DEFAULT_STAFF_RECORDS: StaffAccountRecord[] = [
  {
    id: "staff-default-1",
    name: "Order & Dispatch Staff",
    email: "dispatch.maveron@gmail.com",
    phone: "01700000000",
    roleTitle: "Order & Courier Executive",
    active: true,
    passwordHash: hashStaffPassword(initialSeedPassword),
    passwordUpdatedAt: SEED_TIMESTAMP,
    accessCode: "MAV-STAFF-01",
    createdAt: SEED_TIMESTAMP,
    lastActiveAt: SEED_TIMESTAMP,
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

// --- Optional Mongoose Model ---
const StaffSchema = new Schema<StaffAccountRecord>(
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

const StaffModel: Model<StaffAccountRecord> =
  (mongoose.models.StaffAccount as Model<StaffAccountRecord>) ||
  mongoose.model<StaffAccountRecord>("StaffAccount", StaffSchema);

const DATA_DIR = path.join(process.cwd(), ".data");
const STAFFS_FILE = path.join(DATA_DIR, "staff-accounts.json");

const globalForStaff = globalThis as typeof globalThis & {
  __maveronStaffMemory?: StaffAccountRecord[];
};

if (!globalForStaff.__maveronStaffMemory) {
  globalForStaff.__maveronStaffMemory = [...DEFAULT_STAFF_RECORDS];
}

function hasMongoUri(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
}

async function ensureMongoConnected(): Promise<boolean> {
  if (!hasMongoUri()) return false;
  try {
    if (mongoose.connection.readyState === 1) return true;
    // চাইলে আপনার নিজস্ব connectDB() কল করতে পারেন:
    // await connectDB();
    await mongoose.connect(process.env.MONGODB_URI!.trim());
    return mongoose.connection.readyState === 1;
  } catch (err) {
    console.warn("MongoDB staff connection fallback:", err);
    return false;
  }
}

export async function readStaffs(): Promise<StaffAccountRecord[]> {
  if (await ensureMongoConnected()) {
    try {
      const count = await StaffModel.countDocuments();
      if (count === 0) {
        await StaffModel.insertMany(DEFAULT_STAFF_RECORDS);
      }
      const docs = await StaffModel.find({}).lean<StaffAccountRecord[]>();
      if (Array.isArray(docs) && docs.length > 0) {
        globalForStaff.__maveronStaffMemory = docs;
        return docs;
      }
    } catch (err) {
      console.warn("MongoDB staff read fallback:", err);
    }
  }

  try {
    const raw = await fs.readFile(STAFFS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      globalForStaff.__maveronStaffMemory = parsed;
      return parsed;
    }
  } catch {
    // Fallback to in-memory
  }

  return globalForStaff.__maveronStaffMemory || [...DEFAULT_STAFF_RECORDS];
}

export async function saveStaffs(staffs: StaffAccountRecord[]): Promise<void> {
  globalForStaff.__maveronStaffMemory = staffs;

  if (await ensureMongoConnected()) {
    try {
      const ids = staffs.map((s) => s.id);
      await StaffModel.deleteMany({ id: { $nin: ids } });
      for (const staff of staffs) {
        await StaffModel.updateOne(
          { id: staff.id },
          { $set: staff },
          { upsert: true }
        );
      }
      return;
    } catch (err) {
      console.warn("MongoDB staff write fallback:", err);
    }
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STAFFS_FILE, JSON.stringify(staffs, null, 2), "utf8");
  } catch (err) {
    console.warn("Staffs disk write fallback to memory:", err);
  }
}

export async function touchStaffLastActive(staffId: string): Promise<void> {
  const nowIso = new Date().toISOString();
  const staffs = await readStaffs();
  const updated = staffs.map((s) =>
    s.id === staffId ? { ...s, lastActiveAt: nowIso } : s
  );
  await saveStaffs(updated);
}