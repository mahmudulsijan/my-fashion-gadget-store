import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { Order } from "@/app/models/Order";
import Product from "@/app/models/Product";
import StockLedger from "@/app/models/StockLedger";
import { getAdminSession, hasAdminAccess } from "@/app/lib/adminAuth";
import { applyDeliveredOrderStockDeduction } from "@/app/lib/stockLedger";
import { sendAdminAlert } from "@/app/lib/notifyAdmin";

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

async function restoreStockForReversedOrder(orderDoc: any) {
  if (!orderDoc || !orderDoc.stockDeducted) {
    return;
  }

  const items = Array.isArray(orderDoc.items) ? orderDoc.items : [];
  const refCode =
    orderDoc.orderId || orderDoc.courierTrackingCode || String(orderDoc._id || "");

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity || 0));
    if (!qty) continue;

    let product: any = null;
    if (item.productId && mongoose.Types.ObjectId.isValid(String(item.productId))) {
      product = await Product.findById(String(item.productId));
    }
    if (!product && item.name) {
      product = await Product.findOne({ name: String(item.name).trim() });
    }
    if (!product) continue;

    const currentStock = Number(product.stock ?? 0);
    const nextStock = currentStock + qty;
    const unitCost = Number(product.buyingPrice ?? 0);

    product.stock = nextStock;
    await product.save();

    const variant = [item.color, item.size].filter(Boolean).join(" / ");

    await StockLedger.create({
      productId: product._id,
      productName: product.name,
      sku: product.sku || "",
      variant,
      type: "RETURN_IN",
      quantityChange: qty,
      balanceAfter: nextStock,
      unitCost,
      totalCost: Number((qty * unitCost).toFixed(2)),
      reference: refCode,
      note: `Stock restored on order ${orderDoc.status} (${qty} pcs)`,
    });
  }

  orderDoc.stockDeducted = false;
  await orderDoc.save();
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

    const existingOrder: any = await Order.findById(id);
    if (!existingOrder) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const prevPaymentVerified = Boolean(existingOrder.paymentVerified);

    const body = await req.json();
    const nowIso = new Date().toISOString();
    let nextStatus = existingOrder.status as string;

    if (typeof body.status === "string" && body.status.trim()) {
      const candidateStatus = body.status.trim();
      if (!ALLOWED_STATUSES.includes(candidateStatus)) {
        return NextResponse.json(
          { success: false, message: "Invalid order status" },
          { status: 400 }
        );
      }
      nextStatus = candidateStatus;
      existingOrder.status = nextStatus;
      existingOrder.set("statusUpdatedAt", nowIso);
    } else if (
      typeof body.address !== "string" &&
      typeof body.paymentVerified !== "boolean" &&
      typeof body.courierName !== "string" &&
      typeof body.courierTrackingCode !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "No valid fields to update" },
        { status: 400 }
      );
    }

    if (typeof body.address === "string" && body.address.trim()) {
      existingOrder.address = body.address.trim();
    }

    if (typeof body.paymentVerified === "boolean") {
      existingOrder.set("paymentVerified", body.paymentVerified);
      existingOrder.set(
        "paymentVerifiedAt",
        body.paymentVerified ? nowIso : null
      );
    }

    if (typeof body.courierName === "string") {
      existingOrder.set("courierName", body.courierName.trim());
    }

    if (typeof body.courierTrackingCode === "string") {
      const trimmedCode = body.courierTrackingCode.trim();
      existingOrder.set("courierTrackingCode", trimmedCode);
      if (trimmedCode) {
        existingOrder.set("courierDispatchedAt", nowIso);
      }
    }

    existingOrder.set("lastUpdatedByRole", session.role);
    existingOrder.set("lastUpdatedById", session.adminId);
    existingOrder.set("lastUpdatedAt", nowIso);

    await existingOrder.save();

    if (!prevPaymentVerified && Boolean(existingOrder.paymentVerified)) {
      const readableOrderId = String(
        existingOrder.orderId || existingOrder._id || id
      );
      await sendAdminAlert({
        type: "PAYMENT_SUBMITTED",
        orderId: readableOrderId,
        customerName: String(existingOrder.customerName || "Customer"),
        phone: String(existingOrder.phone || ""),
        amount: Number(
          existingOrder.advancePaidAmount || existingOrder.totalAmount || 0
        ),
        paymentMethod: String(existingOrder.paymentMethod || "Verified"),
        trxId: String(existingOrder.advanceTrxId || "") || undefined,
      });
    }

    // ডেলিভারি কমপ্লিট হলে স্টক বাদ দেওয়া (শুধু একবারই)
    if (nextStatus === "Delivered" && !existingOrder.stockDeducted) {
      await applyDeliveredOrderStockDeduction(existingOrder);
    }

    // আগে Delivered হয়ে স্টক কাটা থাকলে, পরে Returned বা Cancelled হলে স্টক ফেরত আনা
    if (
      (nextStatus === "Returned" || nextStatus === "Cancelled") &&
      existingOrder.stockDeducted
    ) {
      await restoreStockForReversedOrder(existingOrder);
    }

    const updatedOrder = await Order.findById(id).lean();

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