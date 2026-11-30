import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { Order } from "@/app/models/Order";
import { hasAdminAccess } from "@/app/lib/adminAuth";

function getPathaoBaseUrl(): string {
  const raw =
    process.env.PATHAO_BASE_URL ||
    process.env.PATHAO_BASE_UR ||
    "https://api-hermes.pathao.com";
  return raw.replace(/\/+$/, "");
}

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

async function getPathaoAccessToken(baseUrl: string): Promise<string> {
  const clientId = process.env.PATHAO_CLIENT_ID;
  const clientSecret = process.env.PATHAO_CLIENT_SECRET;
  const username = process.env.PATHAO_USERNAME;
  const password = process.env.PATHAO_PASSWORD;

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error("Pathao credentials missing in .env");
  }

  const tokenRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "password",
      username,
      password,
    }),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(tokenData?.message || "Failed to issue Pathao access token");
  }

  return String(tokenData.access_token);
}

export async function POST(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const storeId = Number(process.env.PATHAO_STORE_ID);
    if (!storeId) {
      return NextResponse.json(
        { success: false, message: "PATHAO_STORE_ID missing in .env" },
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

    const baseUrl = getPathaoBaseUrl();
    const accessToken = await getPathaoAccessToken(baseUrl);

    const orderObj = order.toObject() as Record<string, unknown>;
    const codAmount = getCodAmount(orderObj);
    const totalQty = Array.isArray(order.items)
      ? order.items.reduce(
          (sum: number, i: { quantity?: number }) => sum + (Number(i.quantity) || 1),
          0
        )
      : 1;

    const itemDesc = Array.isArray(order.items)
      ? order.items
          .map((i: { name?: string; quantity?: number }) => `${i.name} x${i.quantity || 1}`)
          .join(", ")
      : "MAVÉRON Order";

    const createRes = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        store_id: storeId,
        merchant_order_id: String(orderObj.orderId || order._id.toString().slice(-8)),
        recipient_name: String(order.customerName || "Customer").slice(0, 100),
        recipient_phone: normalizePhone(String(order.phone || "")),
        recipient_address: String(order.address || "").slice(0, 250),
        delivery_type: 48, // Normal Delivery
        item_type: 2, // Parcel
        special_instruction: "",
        item_quantity: Math.max(1, totalQty),
        item_weight: 0.5,
        amount_to_collect: codAmount,
        item_description: itemDesc.slice(0, 200),
      }),
    });

    const createData = await createRes.json().catch(() => ({}));
    const consignmentId = String(
      createData?.data?.consignment_id || createData?.consignment_id || ""
    ).trim();

    if (!createRes.ok || !consignmentId) {
      return NextResponse.json(
        {
          success: false,
          message:
            createData?.message ||
            "Pathao parcel creation failed. Check credentials or address.",
          raw: createData,
        },
        { status: 400 }
      );
    }

    order.courierName = "Pathao Courier";
    order.courierTrackingCode = consignmentId;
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
      courierName: "Pathao Courier",
      trackingCode: consignmentId,
      status: order.status,
      order,
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: `Pathao booking error: ${detail}` },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const consignmentId = String(searchParams.get("trackingCode") || "").trim();

    if (!consignmentId) {
      return NextResponse.json(
        { success: false, message: "trackingCode is required" },
        { status: 400 }
      );
    }

    const baseUrl = getPathaoBaseUrl();
    const accessToken = await getPathaoAccessToken(baseUrl);

    const infoRes = await fetch(
      `${baseUrl}/aladdin/api/v1/orders/${encodeURIComponent(consignmentId)}/info`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    const infoData = await infoRes.json().catch(() => ({}));
    return NextResponse.json({
      success: infoRes.ok,
      courierName: "Pathao Courier",
      trackingCode: consignmentId,
      deliveryStatus:
        infoData?.data?.order_status || infoData?.order_status || "In Transit",
      raw: infoData,
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: `Failed to check Pathao status: ${detail}` },
      { status: 500 }
    );
  }
}