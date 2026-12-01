import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
} from "@/app/lib/adminAuth";
import { readStaffsFromDisk, verifyStaffPassword } from "@/app/api/staffs/route";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_FAILED_ATTEMPTS = 6;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours

const globalForLoginRateLimit = globalThis as typeof globalThis & {
  __maveronAdminLoginRateLimit?: Map<string, RateLimitEntry>;
};

const loginRateLimitMap =
  globalForLoginRateLimit.__maveronAdminLoginRateLimit ||
  new Map<string, RateLimitEntry>();
globalForLoginRateLimit.__maveronAdminLoginRateLimit = loginRateLimitMap;

function normalizeEnvSecret(value?: string): string {
  if (!value) return "";
  return value.replace(/\r?\n/g, "").trim();
}

function isPasswordMatch(input: string, expected: string): boolean {
  if (!input || !expected) return false;
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  const realIp = req.headers.get("x-real-ip") || "";
  const ip =
    forwarded.split(",")[0]?.trim() || realIp.trim() || "local-client";
  return `admin-login:${ip}`;
}

function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = loginRateLimitMap.get(key);
  if (!existing || now > existing.resetAt) {
    loginRateLimitMap.delete(key);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedAttempt(key: string) {
  const now = Date.now();
  const existing = loginRateLimitMap.get(key);
  if (!existing || now > existing.resetAt) {
    loginRateLimitMap.set(key, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return;
  }
  existing.count += 1;
}

function clearRateLimit(key: string) {
  loginRateLimitMap.delete(key);
}

async function resolveRoleAndActor(
  password: string,
  emailInput?: string
): Promise<{
  role: "admin" | "staff";
  adminId: string;
  actorName: string;
  email?: string;
  inactiveBlocked?: boolean;
} | null> {
  const adminPassword = normalizeEnvSecret(process.env.ADMIN_PASSWORD);
  const cleanEmail = String(emailInput || "").trim().toLowerCase();

  // 1. Check Admin password (when no staff email is targeted, or admin password matched)
  if (adminPassword && isPasswordMatch(password, adminPassword) && !cleanEmail) {
    return {
      role: "admin",
      adminId: normalizeEnvSecret(process.env.ADMIN_ID) || "admin-owner",
      actorName: normalizeEnvSecret(process.env.ADMIN_NAME) || "Store Owner",
    };
  }

  // 2. Check Staff account by fixed/allowed email + password
  if (cleanEmail) {
    const staffs = await readStaffsFromDisk();
    const matchedStaff = staffs.find(
      (st) => st.email.trim().toLowerCase() === cleanEmail
    );

    if (!matchedStaff) {
      return null;
    }

    if (matchedStaff.active === false) {
      return {
        role: "staff",
        adminId: matchedStaff.id,
        actorName: matchedStaff.name,
        email: matchedStaff.email,
        inactiveBlocked: true,
      };
    }

    const passwordOk =
      verifyStaffPassword(password, matchedStaff.passwordHash) ||
      Boolean(
        normalizeEnvSecret(process.env.STAFF_PASSWORD) &&
          isPasswordMatch(password, normalizeEnvSecret(process.env.STAFF_PASSWORD))
      );

    if (passwordOk) {
      return {
        role: "staff",
        adminId: matchedStaff.id,
        actorName: matchedStaff.name,
        email: matchedStaff.email,
      };
    }

    return null;
  }

  // 3. Fallback: Admin password or legacy env STAFF_PASSWORD when email is omitted
  if (adminPassword && isPasswordMatch(password, adminPassword)) {
    return {
      role: "admin",
      adminId: normalizeEnvSecret(process.env.ADMIN_ID) || "admin-owner",
      actorName: normalizeEnvSecret(process.env.ADMIN_NAME) || "Store Owner",
    };
  }

  const staffPassword = normalizeEnvSecret(process.env.STAFF_PASSWORD);
  if (staffPassword && isPasswordMatch(password, staffPassword)) {
    return {
      role: "staff",
      adminId: normalizeEnvSecret(process.env.STAFF_ID) || "staff-operations",
      actorName:
        normalizeEnvSecret(process.env.STAFF_NAME) ||
        "Order & Inventory Staff",
    };
  }

  return null;
}

export async function POST(req: NextRequest) {
  const rateKey = getClientKey(req);
  const rateCheck = checkRateLimit(rateKey);

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        success: false,
        message: `অনেকবার ভুল পাসওয়ার্ড চেষ্টা করা হয়েছে। ${rateCheck.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSec) },
      }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const password = String(body?.password || "");
    const email = typeof body?.email === "string" ? body.email : "";

    if (!password) {
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        { success: false, message: "পাসওয়ার্ড দিন" },
        { status: 400 }
      );
    }

    const identity = await resolveRoleAndActor(password, email);
    if (!identity) {
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        { success: false, message: "Invalid admin or staff credentials" },
        { status: 401 }
      );
    }

    if (identity.inactiveBlocked) {
      return NextResponse.json(
        {
          success: false,
          message: "এই স্টাফ অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয় (Inactive) করা আছে।",
        },
        { status: 403 }
      );
    }

    clearRateLimit(rateKey);

    const loginTime = new Date().toISOString();
    const now = Date.now();
    const token = createAdminSessionToken(
      now,
      identity.role,
      identity.adminId,
      identity.actorName
    );

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Admin session secret is not configured" },
        { status: 500 }
      );
    }

    const res = NextResponse.json({
      success: true,
      message: "Authenticated",
      role: identity.role,
      adminId: identity.adminId,
      email: identity.email,
      loginTime,
      user: {
        id: identity.adminId,
        name: identity.actorName,
        email: identity.email,
        role: identity.role,
      },
    });

    res.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return res;
  } catch (err) {
    console.error("POST /api/admin/login error:", err);
    return NextResponse.json(
      { success: false, message: "Login failed" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const logoutTime = new Date().toISOString();
  const res = NextResponse.json({
    success: true,
    message: "Logged out",
    logoutTime,
  });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}