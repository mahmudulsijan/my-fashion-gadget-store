import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB as dbConnect } from "@/app/lib/mongodb";
import Staff from "@/app/models/Staff";

function verifySignedSessionToken(
  token: string | undefined,
  secret: string
): Record<string, unknown> | null {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Record<string, unknown>;

    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractAllowedSections(
  allowedSectionsRaw: unknown,
  permissionsRaw: unknown
): string[] {
  const fromArray = Array.isArray(allowedSectionsRaw)
    ? allowedSectionsRaw.filter(
        (item): item is string => typeof item === "string" && item.trim().length > 0
      )
    : [];

  if (fromArray.length > 0) {
    return Array.from(new Set(fromArray));
  }

  if (permissionsRaw && typeof permissionsRaw === "object") {
    return Object.entries(permissionsRaw as Record<string, unknown>)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([key]) => key);
  }

  return [];
}

export async function GET(req: NextRequest) {
  const authSecret = process.env.AUTH_SECRET?.trim();
  if (!authSecret) {
    return NextResponse.json(
      { success: false, user: null, message: "Missing AUTH_SECRET" },
      { status: 500 }
    );
  }

  const token = req.cookies.get("auth_session")?.value;
  const payload = verifySignedSessionToken(token, authSecret);

  if (!payload || typeof payload.email !== "string") {
    return NextResponse.json({ success: false, user: null }, { status: 401 });
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const fallbackName =
    typeof payload.name === "string" && payload.name.trim()
      ? payload.name.trim()
      : normalizedEmail.split("@")[0];
  const avatar = typeof payload.avatar === "string" ? payload.avatar : "";
  const provider =
    typeof payload.provider === "string" ? payload.provider : "google";

  let role = typeof payload.role === "string" ? payload.role : "Staff";
  let isActive = true;
  let allowedSections: string[] = [];

  try {
    await dbConnect();
    const staffDoc = await Staff.findOne({ email: normalizedEmail })
      .select("role isActive active allowedSections permissions")
      .lean<{
        role?: string;
        isActive?: boolean;
        active?: boolean;
        allowedSections?: unknown;
        permissions?: unknown;
      } | null>();

    if (staffDoc) {
      if (typeof staffDoc.role === "string" && staffDoc.role.trim()) {
        role = staffDoc.role.trim();
      }

      if (typeof staffDoc.isActive === "boolean") {
        isActive = staffDoc.isActive;
      } else if (typeof staffDoc.active === "boolean") {
        isActive = staffDoc.active;
      } else {
        isActive = true;
      }

      allowedSections = isActive
        ? extractAllowedSections(staffDoc.allowedSections, staffDoc.permissions)
        : [];
    }
  } catch (error) {
    console.error("GET /api/auth/me DB lookup failed:", error);
    return NextResponse.json(
      {
        success: false,
        user: null,
        message: "Failed to load user permissions",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    user: {
      email: normalizedEmail,
      name: fallbackName,
      avatar,
      provider,
      role,
      isActive,
      allowedSections,
    },
    allowedSections,
  });
}