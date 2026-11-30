import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { Order } from "@/app/models/Order";
import { getAdminSession, hasAdminAccess } from "@/app/lib/adminAuth";

const ALLOWED_STATUSES = [
  "Pending",
  "Confirmed",
  "Packed",
  "Processing",
  "Shipped",
  "Delivered",
  "Returned",
  "Cancelled",
];

function getPathaoBaseUrl(): string {
  const raw =
    process.env.PATHAO_BASE_URL ||
    process.env.PATHAO_BASE_UR ||
    "https://api-hermes.pathao.com";
  return raw.replace(/\/+$/, "");
}

async function fetchLiveCourierStatus(
  courierName?: string,
  trackingCode?: string
): Promise<string | null> {
  const c = String(courierName || "").toLowerCase();
  const code = String(trackingCode || "").trim();
  if (!c || !code) return null;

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

    if (
      c.includes("pathao") &&
      process.env.PATHAO_CLIENT_ID &&
      process.env.PATHAO_CLIENT_SECRET &&
      process.env.PATHAO_USERNAME &&
      process.env.PATHAO_PASSWORD
    ) {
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
      });
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (tokenRes.ok && tokenData?.access_token) {
        const infoRes = await fetch(
          `${baseUrl}/aladdin/api/v1/orders/${encodeURIComponent(code)}/info`,
          {
            headers: {
              Authorization: `Bearer ${tokenData.access_token}`,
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
    }
  } catch {
    // fallback silently
  }

  return null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin or Staff access required" },
        { status: 401 }
      );
    }

    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const order = await Order.findById(id).lean();
    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const liveCourierStatus = await fetchLiveCourierStatus(
      order.courierName as string | undefined,
      order.courierTrackingCode as string | undefined
    );

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        liveCourierStatus,
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch order";
    console.error("GET /api/orders/[id] error:", err);
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = getAdminSession(req);
    if (!session || !["admin", "staff"].includes(session.role)) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin or Staff access required" },
        { status: 401 }
      );
    }

    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const updates: Record<string, unknown> = {};
    const nowIso = new Date().toISOString();

    if (typeof body.status === "string" && body.status.trim()) {
      const nextStatus = body.status.trim();
      if (!ALLOWED_STATUSES.includes(nextStatus)) {
        return NextResponse.json(
          { success: false, message: "Invalid order status" },
          { status: 400 }
        );
      }
      updates.status = nextStatus;
      updates.statusUpdatedAt = nowIso;
    }

    if (typeof body.address === "string" && body.address.trim()) {
      updates.address = body.address.trim();
    }

    if (typeof body.paymentVerified === "boolean") {
      updates.paymentVerified = body.paymentVerified;
      updates.paymentVerifiedAt = body.paymentVerified ? nowIso : null;
    }

    if (typeof body.courierName === "string") {
      updates.courierName = body.courierName.trim();
    }

    if (typeof body.courierTrackingCode === "string") {
      updates.courierTrackingCode = body.courierTrackingCode.trim();
      if (body.courierTrackingCode.trim()) {
        updates.courierDispatchedAt = nowIso;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields to update" },
        { status: 400 }
      );
    }

    updates.lastUpdatedByRole = session.role;
    updates.lastUpdatedById = session.adminId;
    updates.lastUpdatedAt = nowIso;

    const updatedOrder = await Order.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true, strict: false }
    ).lean();

    if (!updatedOrder) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      updatedBy: {
        role: session.role,
        adminId: session.adminId,
        at: nowIso,
      },
      message: "Order updated successfully",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update order";
    console.error("PATCH /api/orders/[id] error:", err);
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!hasAdminAccess(req, ["admin"])) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Only Admin can delete orders",
        },
        { status: 403 }
      );
    }

    await connectDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const deletedOrder = await Order.findByIdAndDelete(id).lean();
    if (!deletedOrder) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete order";
    console.error("DELETE /api/orders/[id] error:", err);
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}