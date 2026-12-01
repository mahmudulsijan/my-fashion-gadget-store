import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { Coupon, DiscountType } from "@/app/models/Coupon";

function isAuthorizedAdmin(req: NextRequest): boolean {
  const adminSecret = process.env.ADMIN_SECRET || process.env.ADMIN_API_KEY;
  if (!adminSecret) {
    return process.env.NODE_ENV !== "production";
  }
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const customHeader = req.headers.get("x-admin-key") || "";
  return token === adminSecret || customHeader === adminSecret;
}

function parseOptionalNonNegativeNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  if (Number.isNaN(num) || num < 0) return Number.NaN;
  return num;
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
    const minOrderAmount =
      body.minOrderAmount !== undefined && body.minOrderAmount !== ""
        ? Number(body.minOrderAmount)
        : 0;
    const maxDiscountAmount = parseOptionalNonNegativeNumber(
      body.maxDiscountAmount
    );
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    let usageLimit: number | null = null;
    if (
      body.usageLimit !== undefined &&
      body.usageLimit !== null &&
      body.usageLimit !== ""
    ) {
      const parsedLimit = Number(body.usageLimit);
      if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
        return NextResponse.json(
          { success: false, message: "Usage limit must be a positive integer." },
          { status: 400 }
        );
      }
      usageLimit = parsedLimit;
    }

    let expiresAt: Date | null = null;
    if (body.expiresAt !== undefined && body.expiresAt !== null && body.expiresAt !== "") {
      const parsedDate = new Date(body.expiresAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid expiration date." },
          { status: 400 }
        );
      }
      expiresAt = parsedDate;
    }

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

    if (Number.isNaN(minOrderAmount) || minOrderAmount < 0) {
      return NextResponse.json(
        { success: false, message: "Minimum order amount cannot be negative." },
        { status: 400 }
      );
    }

    if (maxDiscountAmount !== null && Number.isNaN(maxDiscountAmount)) {
      return NextResponse.json(
        { success: false, message: "Maximum discount amount cannot be negative." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await Coupon.findOne({ code }).lean();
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
      maxDiscountAmount: maxDiscountAmount ?? undefined,
      isActive,
      usageLimit,
      expiresAt,
    });

    return NextResponse.json(
      { success: true, coupon: created },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { success: false, message: "Coupon code already exists." },
        { status: 409 }
      );
    }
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

    await connectDB();
    const current = await Coupon.findById(id).lean();
    if (!current) {
      return NextResponse.json(
        { success: false, message: "Coupon not found." },
        { status: 404 }
      );
    }

    const nextType: DiscountType =
      body.discountType === "fixed" || body.discountType === "percentage"
        ? body.discountType
        : current.discountType;

    const nextValue =
      body.discountValue !== undefined
        ? Number(body.discountValue)
        : current.discountValue;

    if (Number.isNaN(nextValue) || nextValue <= 0) {
      return NextResponse.json(
        { success: false, message: "Discount value must be greater than 0." },
        { status: 400 }
      );
    }

    if (nextType === "percentage" && nextValue > 100) {
      return NextResponse.json(
        { success: false, message: "Percentage discount cannot exceed 100%." },
        { status: 400 }
      );
    }

    const $set: Record<string, unknown> = {
      discountType: nextType,
      discountValue: nextValue,
    };
    const $unset: Record<string, string> = {};

    if (typeof body.isActive === "boolean") {
      $set.isActive = body.isActive;
    }

    if (body.minOrderAmount !== undefined) {
      const minOrder = Number(body.minOrderAmount);
      if (Number.isNaN(minOrder) || minOrder < 0) {
        return NextResponse.json(
          { success: false, message: "Minimum order amount cannot be negative." },
          { status: 400 }
        );
      }
      $set.minOrderAmount = minOrder;
    }

    if (body.maxDiscountAmount !== undefined) {
      const parsedMax = parseOptionalNonNegativeNumber(body.maxDiscountAmount);
      if (parsedMax !== null && Number.isNaN(parsedMax)) {
        return NextResponse.json(
          { success: false, message: "Maximum discount amount cannot be negative." },
          { status: 400 }
        );
      }
      if (parsedMax === null) {
        $unset.maxDiscountAmount = "";
      } else {
        $set.maxDiscountAmount = parsedMax;
      }
    }

    if (body.usageLimit !== undefined) {
      if (body.usageLimit === null || body.usageLimit === "") {
        $set.usageLimit = null;
      } else {
        const parsedLimit = Number(body.usageLimit);
        if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
          return NextResponse.json(
            { success: false, message: "Usage limit must be a positive integer." },
            { status: 400 }
          );
        }
        $set.usageLimit = parsedLimit;
      }
    }

    if (body.expiresAt !== undefined) {
      if (body.expiresAt === null || body.expiresAt === "") {
        $set.expiresAt = null;
      } else {
        const parsedDate = new Date(body.expiresAt);
        if (Number.isNaN(parsedDate.getTime())) {
          return NextResponse.json(
            { success: false, message: "Invalid expiration date." },
            { status: 400 }
          );
        }
        $set.expiresAt = parsedDate;
      }
    }

    const updateQuery: Record<string, unknown> = { $set };
    if (Object.keys($unset).length > 0) {
      updateQuery.$unset = $unset;
    }

    const updated = await Coupon.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    });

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