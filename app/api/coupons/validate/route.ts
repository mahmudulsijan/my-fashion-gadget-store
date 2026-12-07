import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { Coupon, DiscountType } from "@/app/models/Coupon";

export interface CouponCalculationInput {
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  subtotal: number;
  deliveryCharge?: number;
  advancePaidNow?: number;
}

export interface CouponCalculationResult {
  discountAmount: number;
  discountedSubtotal: number;
  deliveryCharge: number;
  totalPayable: number;
  advancePaidNow: number;
  remainingCodDue: number;
}

function normalizeDiscountType(raw: unknown): DiscountType {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "fixed" || val === "flat" || val === "amount") {
    return "fixed";
  }
  return "percentage";
}

function getExpirationTimestamp(expiresAt: unknown): number | null {
  if (!expiresAt) return null;
  if (expiresAt instanceof Date) {
    const t = expiresAt.getTime();
    return Number.isNaN(t) ? null : t;
  }
  const str = String(expiresAt).trim();
  if (!str) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const endOfDay = new Date(`${str}T23:59:59.999`);
    return Number.isNaN(endOfDay.getTime()) ? null : endOfDay.getTime();
  }

  const parsed = new Date(str).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export function calculateCouponBreakdown({
  discountType,
  discountValue,
  maxDiscountAmount,
  subtotal,
  deliveryCharge = 0,
  advancePaidNow = 0,
}: CouponCalculationInput): CouponCalculationResult {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const safeDelivery = Math.max(0, Number(deliveryCharge) || 0);
  const safeAdvance = Math.max(0, Number(advancePaidNow) || 0);
  const safeValue = Math.max(0, Number(discountValue) || 0);

  let rawDiscount = 0;
  if (discountType === "percentage") {
    const cappedPercent = Math.min(100, safeValue);
    rawDiscount = (safeSubtotal * cappedPercent) / 100;
    if (
      typeof maxDiscountAmount === "number" &&
      !Number.isNaN(maxDiscountAmount) &&
      maxDiscountAmount > 0
    ) {
      rawDiscount = Math.min(rawDiscount, maxDiscountAmount);
    }
  } else {
    rawDiscount = safeValue;
  }

  const discountAmount = Math.min(
    safeSubtotal,
    Math.max(0, Math.round(rawDiscount))
  );
  const discountedSubtotal = Math.max(0, safeSubtotal - discountAmount);
  const totalPayable = discountedSubtotal + safeDelivery;
  const remainingCodDue = Math.max(0, totalPayable - safeAdvance);

  return {
    discountAmount,
    discountedSubtotal,
    deliveryCharge: safeDelivery,
    totalPayable,
    advancePaidNow: safeAdvance,
    remainingCodDue,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const subtotal = Math.max(0, Number(body.subtotal) || 0);
    const deliveryCharge = Math.max(0, Number(body.deliveryCharge) || 0);
    const advancePaidNow = Math.max(0, Number(body.advancePaidNow) || 0);

    if (!code) {
      return NextResponse.json(
        { success: false, message: "Please enter a promo code." },
        { status: 400 }
      );
    }

    if (subtotal <= 0) {
      return NextResponse.json(
        { success: false, message: "Cart subtotal must be greater than 0." },
        { status: 400 }
      );
    }

    await connectDB();
    const coupon = await Coupon.findOne({ code }).lean();

    if (!coupon) {
      return NextResponse.json(
        { success: false, message: "Invalid promo code." },
        { status: 404 }
      );
    }

    const isActiveFlag =
      typeof coupon.isActive === "boolean"
        ? coupon.isActive
        : typeof (coupon as { active?: unknown }).active === "boolean"
        ? Boolean((coupon as { active?: boolean }).active)
        : String((coupon as { status?: unknown }).status ?? "active")
            .trim()
            .toLowerCase() !== "inactive";

    if (!isActiveFlag) {
      return NextResponse.json(
        { success: false, message: "This promo code is currently inactive." },
        { status: 400 }
      );
    }

    const expiryTs = getExpirationTimestamp(coupon.expiresAt);
    if (expiryTs !== null && expiryTs <= Date.now()) {
      return NextResponse.json(
        { success: false, message: "This promo code has expired." },
        { status: 400 }
      );
    }

    if (
      typeof coupon.usageLimit === "number" &&
      coupon.usageLimit > 0 &&
      Number(coupon.usedCount || 0) >= coupon.usageLimit
    ) {
      return NextResponse.json(
        { success: false, message: "This promo code usage limit is reached." },
        { status: 400 }
      );
    }

    const minOrder = Number(coupon.minOrderAmount || 0);
    if (subtotal < minOrder) {
      return NextResponse.json(
        {
          success: false,
          message: `Minimum order subtotal of ৳${minOrder.toLocaleString()} is required for ${code}.`,
        },
        { status: 400 }
      );
    }

    const resolvedType = normalizeDiscountType(
      coupon.discountType ?? (coupon as { type?: unknown }).type
    );
    const resolvedValue = Number(
      coupon.discountValue ?? (coupon as { value?: unknown }).value ?? 0
    );

    const breakdown = calculateCouponBreakdown({
      discountType: resolvedType,
      discountValue: resolvedValue,
      maxDiscountAmount: coupon.maxDiscountAmount,
      subtotal,
      deliveryCharge,
      advancePaidNow,
    });

    return NextResponse.json({
      success: true,
      coupon: {
        code: String(coupon.code || code).trim().toUpperCase(),
        discountType: resolvedType,
        discountValue: resolvedValue,
        minOrderAmount: minOrder,
        maxDiscountAmount: coupon.maxDiscountAmount ?? null,
        ...breakdown,
      },
    });
  } catch (error) {
    console.error("POST /api/coupons/validate error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to validate promo code." },
      { status: 500 }
    );
  }
}