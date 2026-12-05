import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { Order } from "@/app/models/Order";

let cachedPathaoToken: { token: string; expiresAt: number } | null = null;

function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length >= 13) {
    return "0" + digits.slice(3, 13);
  }
  return digits;
}

function normalizeEmail(raw: string): string {
  return String(raw || "").trim().toLowerCase();
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(raw));
}

function maskPhone(raw: string): string {
  const clean = normalizePhone(raw);
  if (clean.length < 7) return "***";
  return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
}

function maskAddress(raw: string): string {
  const text = String(raw || "").trim();
  if (!text) return "";
  if (text.length <= 12) return `${text.slice(0, 3)}***${text.slice(-2)}`;
  return `${text.slice(0, 8)} •••••• ${text.slice(-6)}`;
}

function maskCustomerName(raw: string): string {
  const parts = String(raw || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) {
    const p = parts[0];
    return p.length <= 2 ? `${p[0]}*` : `${p.slice(0, 2)}***`;
  }
  return `${parts[0]} ${parts[parts.length - 1][0]}***`;
}

function getPathaoBaseUrl(): string {
  const raw =
    process.env.PATHAO_BASE_URL ||
    process.env.PATHAO_BASE_UR ||
    "https://api-hermes.pathao.com";
  return raw.replace(/\/+$/, "");
}

async function getPathaoAccessToken(): Promise<string | null> {
  if (
    !process.env.PATHAO_CLIENT_ID ||
    !process.env.PATHAO_CLIENT_SECRET ||
    !process.env.PATHAO_USERNAME ||
    !process.env.PATHAO_PASSWORD
  ) {
    return null;
  }

  const now = Date.now();
  if (cachedPathaoToken && cachedPathaoToken.expiresAt > now + 30_000) {
    return cachedPathaoToken.token;
  }

  const baseUrl = getPathaoBaseUrl();
  const tokenRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.PATHAO_CLIENT_ID,
      client_secret: process.env.PATHAO_CLIENT_SECRET,
      grant_type: "password",
      username: process.env.PATHAO_USERNAME,
      password: process.env.PATHAO_PASSWORD,
    }),
    cache: "no-store",
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    return null;
  }

  const expiresInSec = Number(tokenData.expires_in) || 3600;
  cachedPathaoToken = {
    token: String(tokenData.access_token),
    expiresAt: now + expiresInSec * 1000,
  };

  return cachedPathaoToken.token;
}

async function fetchLiveCourierStatus(
  courierName: string,
  trackingCode: string
): Promise<string | null> {
  const c = courierName.toLowerCase();
  const code = trackingCode.trim();
  if (!code) return null;

  try {
    if (
      c.includes("steadfast") &&
      process.env.STEADFAST_API_KEY &&
      process.env.STEADFAST_SECRET_KEY
    ) {
      const res = await fetch(
        `https://portal.packzy.com/api/v1/status_by_trackingcode/${encodeURIComponent(
          code
        )}`,
        {
          headers: {
            "Api-Key": process.env.STEADFAST_API_KEY,
            "Secret-Key": process.env.STEADFAST_SECRET_KEY,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        return String(data?.delivery_status || data?.status || "In Transit");
      }
    }

    if (c.includes("pathao")) {
      const accessToken = await getPathaoAccessToken();
      if (!accessToken) return null;

      const baseUrl = getPathaoBaseUrl();
      const infoRes = await fetch(
        `${baseUrl}/aladdin/api/v1/orders/${encodeURIComponent(code)}/info`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: "no-store",
        }
      );

      if (infoRes.ok) {
        const infoData = await infoRes.json().catch(() => ({}));
        return String(
          infoData?.data?.order_status || infoData?.order_status || "In Transit"
        );
      }
    }
  } catch {
    // ignore live courier fetch failure and fallback to DB status
  }

  return null;
}


export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawOrderId = (searchParams.get("orderId") || "")
      .trim()
      .replace(/^#/, "");
    const rawContact = String(
      searchParams.get("phone") || searchParams.get("email") || ""
    ).trim();

    const isEmailLookup = rawContact.includes("@");
    const cleanEmail = isEmailLookup ? normalizeEmail(rawContact) : "";
    const cleanPhone = !isEmailLookup ? normalizePhone(rawContact) : "";

    if (!rawOrderId || (!cleanPhone && !cleanEmail)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Order ID and Phone Number or Email are both required.",
        },
        { status: 400 }
      );
    }

    if (isEmailLookup) {
      if (!isValidEmail(cleanEmail)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid email address format.",
          },
          { status: 400 }
        );
      }
    } else if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid phone number format.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const escapedOrderId = rawOrderId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const queryConditions: Record<string, unknown>[] = [
      { orderId: new RegExp(`^${escapedOrderId}$`, "i") },
    ];
    if (mongoose.Types.ObjectId.isValid(rawOrderId)) {
      queryConditions.push({ _id: new mongoose.Types.ObjectId(rawOrderId) });
    }

    const candidates = await Order.find({
      $or: queryConditions,
    })
      .select(
        "_id orderId customerName phone email address items totalAmount deliveryCharge advancePaidAmount codDueAmount status courierName courierTrackingCode createdAt"
      )
      .lean();

    const filteredDocs = (candidates || []).filter((doc) => {
      const docRecord = doc as Record<string, unknown>;
      const docPhone = normalizePhone(String(docRecord.phone || ""));
      const docEmail = normalizeEmail(
        String(docRecord.email || docRecord.customerEmail || "")
      );
      const docOrderId = String(docRecord.orderId || "").trim().toLowerCase();
      const docObjectId = String(docRecord._id || "").trim().toLowerCase();
      const targetId = rawOrderId.toLowerCase();

      const idMatched = docOrderId === targetId || docObjectId === targetId;
      const contactMatched = isEmailLookup
        ? Boolean(docEmail) && docEmail === cleanEmail
        : Boolean(docPhone) && docPhone === cleanPhone;

      return idMatched && contactMatched;
    });

    const matchedOrders = await Promise.all(
      filteredDocs.map(async (doc) => {
        const docRecord = doc as Record<string, unknown>;
        const courierName = docRecord.courierName
          ? String(docRecord.courierName)
          : undefined;
        const courierTrackingCode = docRecord.courierTrackingCode
          ? String(docRecord.courierTrackingCode)
          : undefined;

        const liveCourierStatus =
          courierName && courierTrackingCode
            ? await fetchLiveCourierStatus(courierName, courierTrackingCode)
            : null;

        const totalAmount = Number(docRecord.totalAmount) || 0;
        const deliveryCharge =
          typeof docRecord.deliveryCharge === "number"
            ? Number(docRecord.deliveryCharge)
            : undefined;
        const advancePaidAmount =
          typeof docRecord.advancePaidAmount === "number"
            ? Number(docRecord.advancePaidAmount)
            : deliveryCharge;
        const codDueAmount =
          typeof docRecord.codDueAmount === "number"
            ? Number(docRecord.codDueAmount)
            : typeof advancePaidAmount === "number"
            ? Math.max(0, totalAmount - advancePaidAmount)
            : undefined;

        return {
          _id: String(docRecord._id),
          orderId: docRecord.orderId ? String(docRecord.orderId) : undefined,
          customerName: maskCustomerName(String(docRecord.customerName || "")),
          maskedPhone: maskPhone(String(docRecord.phone || "")),
          maskedAddress: maskAddress(String(docRecord.address || "")),
          items: Array.isArray(docRecord.items)
            ? docRecord.items.map((item: Record<string, unknown>) => ({
                name: String(item.name || ""),
                price: Number(item.price) || 0,
                quantity: Number(item.quantity) || 1,
                size: item.size ? String(item.size) : undefined,
                color: item.color ? String(item.color) : undefined,
              }))
            : [],
          totalAmount,
          deliveryCharge,
          advancePaidAmount,
          codDueAmount,
          status: String(docRecord.status || "Pending"),
          courierName,
          courierTrackingCode,
          courierTrackingId: courierTrackingCode,
          liveCourierStatus,
          createdAt: docRecord.createdAt
            ? new Date(docRecord.createdAt as string | Date).toISOString()
            : undefined,
        };
      })
    );

    return NextResponse.json({
      success: true,
      orders: matchedOrders,
    });
  } catch (error) {
    console.error("GET /api/orders/track error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to track order." },
      { status: 500 }
    );
  }
}