import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export interface ActivityRecord {
  id: string;
  type: "Login" | "Checkout" | "Order" | "Review" | "Audit" | "Courier" | "Mail";
  actor: string;
  role?: "admin" | "staff" | "customer";
  detail: string;
  timestamp: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const ACTIVITY_FILE = path.join(DATA_DIR, "activity-logs.json");

const memoryStore: { logs: ActivityRecord[] } = {
  logs: [],
};

async function readLogsFromDisk(): Promise<ActivityRecord[]> {
  try {
    const raw = await fs.readFile(ACTIVITY_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback to memory store when file does not exist or FS is read-only
  }
  return memoryStore.logs;
}

async function writeLogsToDisk(logs: ActivityRecord[]): Promise<void> {
  memoryStore.logs = logs.slice(0, 250);
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      ACTIVITY_FILE,
      JSON.stringify(memoryStore.logs, null, 2),
      "utf8"
    );
  } catch (err) {
    console.warn("Activity log disk write fallback to memory:", err);
  }
}

export async function GET() {
  try {
    const logs = await readLogsFromDisk();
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
  try {
    const body = await req.json().catch(() => ({}));
    const type = (body?.type || "Audit") as ActivityRecord["type"];
    const actor = String(body?.actor || "System").trim() || "System";
    const role = (body?.role || "admin") as ActivityRecord["role"];
    const detail = String(body?.detail || "").trim();
    const timestamp =
      typeof body?.timestamp === "string" && body.timestamp.trim()
        ? body.timestamp.trim()
        : new Date().toISOString();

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
    const updated = [record, ...deduped].slice(0, 250);
    await writeLogsToDisk(updated);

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