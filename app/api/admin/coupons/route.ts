import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { Coupon, DiscountType } from "@/app/models/Coupon";

function isAuthorizedAdmin(req: NextRequest): boolean {
  const adminSecret = process.env.ADMIN_SECRET || process.env.ADMIN_API_KEY;
  if (!adminSecret) return true;
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const customHeader = req.headers.get("x-admin-key") || "";
  return token === adminSecret || customHeader === adminSecret;
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, coupons });
  } catch (error) {
    console.error("GET /api/admin/coupons error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load coupons." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const discountType: DiscountType =
      body.discountType === "fixed" ? "fixed" : "percentage";
    const discountValue = Number(body.discountValue);
    const minOrderAmount = Math.max(0, Number(body.minOrderAmount) || 0);
    const maxDiscountAmount =
      body.maxDiscountAmount !== undefined &&
      body.maxDiscountAmount !== null &&
      body.maxDiscountAmount !== ""
        ? Math.max(0, Number(body.maxDiscountAmount))
        : undefined;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const usageLimit =
      body.usageLimit !== undefined &&
      body.usageLimit !== null &&
      body.usageLimit !== "" &&
      Number(body.usageLimit) > 0
        ? Math.floor(Number(body.usageLimit))
        : null;
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    if (!code) {
      return NextResponse.json(
        { success: false, message: "Promo code is required." },
        { status: 400 }
      );
    }

    if (Number.isNaN(discountValue) || discountValue <= 0) {
      return NextResponse.json(
        { success: false, message: "Discount value must be greater than 0." },
        { status: 400 }
      );
    }

    if (discountType === "percentage" && discountValue > 100) {
      return NextResponse.json(
        { success: false, message: "Percentage discount cannot exceed 100%." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await Coupon.findOne({ code });
    if (existing) {
      return NextResponse.json(
        { success: false, message: `Coupon "${code}" already exists.` },
        { status: 409 }
      );
    }

    const created = await Coupon.create({
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      isActive,
      usageLimit,
      expiresAt:
        expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
    });

    return NextResponse.json(
      { success: true, coupon: created },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/coupons error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create coupon." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid coupon ID." },
        { status: 400 }
      );
    }

    const updateFields: Record<string, unknown> = {};
    if (typeof body.isActive === "boolean") updateFields.isActive = body.isActive;
    if (body.discountType === "fixed" || body.discountType === "percentage") {
      updateFields.discountType = body.discountType;
    }
    if (body.discountValue !== undefined && Number(body.discountValue) > 0) {
      updateFields.discountValue = Number(body.discountValue);
    }
    if (body.minOrderAmount !== undefined) {
      updateFields.minOrderAmount = Math.max(0, Number(body.minOrderAmount) || 0);
    }
    if (body.maxDiscountAmount !== undefined) {
      updateFields.maxDiscountAmount =
        body.maxDiscountAmount === null || body.maxDiscountAmount === ""
          ? undefined
          : Math.max(0, Number(body.maxDiscountAmount));
    }

    await connectDB();
    const updated = await Coupon.findByIdAndUpdate(id, updateFields, {
      new: true,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Coupon not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, coupon: updated });
  } catch (error) {
    console.error("PATCH /api/admin/coupons error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update coupon." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = String(searchParams.get("id") || "").trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid coupon ID." },
        { status: 400 }
      );
    }

    await connectDB();
    const deleted = await Coupon.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Coupon not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Coupon deleted." });
  } catch (error) {
    console.error("DELETE /api/admin/coupons error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete coupon." },
      { status: 500 }
    );
  }
}