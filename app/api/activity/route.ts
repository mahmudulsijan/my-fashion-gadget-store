import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { hasAdminAccess } from "@/app/lib/adminAuth";

export interface ActivityRecord {
  id: string;
  type: "Login" | "Checkout" | "Order" | "Review" | "Audit" | "Courier" | "Mail";
  actor: string;
  role?: "admin" | "staff" | "customer";
  detail: string;
  timestamp: string;
}

const ALLOWED_TYPES: ActivityRecord["type"][] = [
  "Login",
  "Checkout",
  "Order",
  "Review",
  "Audit",
  "Courier",
  "Mail",
];

const ALLOWED_ROLES: NonNullable<ActivityRecord["role"]>[] = [
  "admin",
  "staff",
  "customer",
];

const DATA_DIR = path.join(process.cwd(), ".data");
const ACTIVITY_FILE = path.join(DATA_DIR, "activity-logs.json");
const MAX_LOGS = 250;

const memoryStore: { logs: ActivityRecord[] } = {
  logs: [],
};

function isValidType(value: unknown): value is ActivityRecord["type"] {
  return typeof value === "string" && ALLOWED_TYPES.includes(value as ActivityRecord["type"]);
}

function isValidRole(value: unknown): value is NonNullable<ActivityRecord["role"]> {
  return (
    typeof value === "string" &&
    ALLOWED_ROLES.includes(value as NonNullable<ActivityRecord["role"]>)
  );
}

async function readLogsFromDisk(): Promise<ActivityRecord[]> {
  try {
    const raw = await fs.readFile(ACTIVITY_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryStore.logs = parsed.slice(0, MAX_LOGS);
      return memoryStore.logs;
    }
  } catch {
    // Fallback to memory store when file does not exist or FS is read-only
  }
  return memoryStore.logs;
}

async function writeLogsToDisk(logs: ActivityRecord[]): Promise<ActivityRecord[]> {
  const trimmed = logs.slice(0, MAX_LOGS);
  memoryStore.logs = trimmed;

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(ACTIVITY_FILE, JSON.stringify(trimmed, null, 2), "utf8");
  } catch (err) {
    console.warn("Activity log disk write fallback to memory:", err);
  }

  return trimmed;
}

export async function GET(req: NextRequest) {
  if (!hasAdminAccess(req, ["admin", "staff"])) {
    return NextResponse.json(
      { success: false, message: "Unauthorized", logs: [] },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const typeFilter = searchParams.get("type");
    const limitParam = searchParams.get("limit");

    let logs = await readLogsFromDisk();

    if (typeFilter && isValidType(typeFilter)) {
      logs = logs.filter((item) => item.type === typeFilter);
    }

    if (limitParam) {
      const parsedLimit = Number(limitParam);
      if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
        logs = logs.slice(0, Math.min(MAX_LOGS, Math.floor(parsedLimit)));
      }
    }

    return NextResponse.json({
      success: true,
      logs,
    });
  } catch (err) {
    console.error("GET /api/activity error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load activity logs", logs: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!hasAdminAccess(req, ["admin", "staff"])) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));

    const type: ActivityRecord["type"] = isValidType(body?.type)
      ? body.type
      : "Audit";
    const actor = String(body?.actor || "System").trim() || "System";
    const role: NonNullable<ActivityRecord["role"]> = isValidRole(body?.role)
      ? body.role
      : "admin";
    const detail = String(body?.detail || "").trim();

    const parsedDate =
      typeof body?.timestamp === "string" && body.timestamp.trim()
        ? new Date(body.timestamp.trim())
        : new Date();
    const timestamp = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    if (!detail) {
      return NextResponse.json(
        { success: false, message: "Activity detail is required" },
        { status: 400 }
      );
    }

    const record: ActivityRecord = {
      id:
        typeof body?.id === "string" && body.id.trim()
          ? body.id.trim()
          : `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      actor,
      role,
      detail,
      timestamp,
    };

    const existing = await readLogsFromDisk();
    const deduped = existing.filter(
      (item) =>
        !(
          item.type === record.type &&
          item.actor === record.actor &&
          item.detail === record.detail &&
          item.timestamp === record.timestamp
        )
    );

    const updated = await writeLogsToDisk([record, ...deduped]);

    return NextResponse.json(
      {
        success: true,
        log: record,
        logs: updated,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/activity error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to save activity log" },
      { status: 500 }
    );
  }
}