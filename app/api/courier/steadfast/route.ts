import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { Order } from "@/app/models/Order";
import { hasAdminAccess } from "@/app/lib/adminAuth";

const STEADFAST_BASE_URL = "https://portal.packzy.com/api/v1";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length >= 13) {
    return "0" + digits.slice(3, 13);
  }
  return digits.slice(0, 11);
}

function getCodAmount(order: Record<string, unknown>): number {
  if (typeof order.codDueAmount === "number" && Number.isFinite(order.codDueAmount)) {
    return Math.max(0, Math.round(order.codDueAmount));
  }
  const total = Number(order.totalAmount) || 0;
  const advance = Number(order.advancePaidAmount) || 0;
  return order.paymentVerified ? 0 : Math.max(0, Math.round(total - advance));
}

export async function POST(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const apiKey = process.env.STEADFAST_API_KEY;
    const secretKey = process.env.STEADFAST_SECRET_KEY;

    if (!apiKey || !secretKey) {
      return NextResponse.json(
        {
          success: false,
          message: "STEADFAST_API_KEY or STEADFAST_SECRET_KEY missing in .env",
        },
        { status: 500 }
      );
    }

    const body = await req.json();
    const orderId = String(body?.orderId || "").trim();

    if (!orderId) {
      return NextResponse.json(
        { success: false, message: "orderId is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const orderObj = order.toObject() as Record<string, unknown>;
    const codAmount = getCodAmount(orderObj);
    const invoice = String(orderObj.orderId || order._id.toString().slice(-8));
    const itemsSummary = Array.isArray(order.items)
      ? order.items
          .map(
            (i: { name?: string; quantity?: number; size?: string }) =>
              `${i.name || "Item"}${i.size ? ` (${i.size})` : ""} x${i.quantity || 1}`
          )
          .join(", ")
      : "MAVÉRON Parcel";

    const sfRes = await fetch(`${STEADFAST_BASE_URL}/create_order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
      },
      body: JSON.stringify({
        invoice,
        recipient_name: String(order.customerName || "Customer").slice(0, 100),
        recipient_phone: normalizePhone(String(order.phone || "")),
        recipient_address: String(order.address || "").slice(0, 250),
        cod_amount: codAmount,
        note: itemsSummary.slice(0, 200),
      }),
    });

    const sfData = await sfRes.json().catch(() => ({}));
    const consignment =
      sfData?.consignment && typeof sfData.consignment === "object"
        ? sfData.consignment
        : sfData;

    const trackingCode = String(
      consignment?.tracking_code || consignment?.consignment_id || ""
    ).trim();

    if (!sfRes.ok || !trackingCode) {
      return NextResponse.json(
        {
          success: false,
          message:
            sfData?.message ||
            "Steadfast parcel booking failed. Check API keys or recipient info.",
          raw: sfData,
        },
        { status: 400 }
      );
    }

    order.courierName = "Steadfast Courier";
    order.courierTrackingCode = trackingCode;
    if (
      order.status === "Pending" ||
      order.status === "Confirmed" ||
      order.status === "Packed"
    ) {
      order.status = "Shipped";
    }
    await order.save();

    return NextResponse.json({
      success: true,
      courierName: "Steadfast Courier",
      trackingCode,
      consignmentId: consignment?.consignment_id || trackingCode,
      status: order.status,
      order,
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: `Steadfast booking error: ${detail}` },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const apiKey = process.env.STEADFAST_API_KEY;
    const secretKey = process.env.STEADFAST_SECRET_KEY;

    if (!apiKey || !secretKey) {
      return NextResponse.json(
        { success: false, message: "Steadfast credentials not configured" },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(req.url);
    const trackingCode = String(searchParams.get("trackingCode") || "").trim();

    if (!trackingCode) {
      return NextResponse.json(
        { success: false, message: "trackingCode is required" },
        { status: 400 }
      );
    }

    const res = await fetch(
      `${STEADFAST_BASE_URL}/status_by_trackingcode/${encodeURIComponent(
        trackingCode
      )}`,
      {
        headers: {
          "Api-Key": apiKey,
          "Secret-Key": secretKey,
        },
        cache: "no-store",
      }
    );

    const data = await res.json().catch(() => ({}));
    return NextResponse.json({
      success: res.ok,
      courierName: "Steadfast Courier",
      trackingCode,
      deliveryStatus: data?.delivery_status || data?.status || "In Transit",
      raw: data,
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: `Failed to check Steadfast status: ${detail}` },
      { status: 500 }
    );
  }
}