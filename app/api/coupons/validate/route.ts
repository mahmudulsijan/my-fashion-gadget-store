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
    rawDiscount = (safeSubtotal * safeValue) / 100;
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

    if (!coupon.isActive) {
      return NextResponse.json(
        { success: false, message: "This promo code is currently inactive." },
        { status: 400 }
      );
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) {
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

    const breakdown = calculateCouponBreakdown({
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue || 0),
      maxDiscountAmount: coupon.maxDiscountAmount,
      subtotal,
      deliveryCharge,
      advancePaidNow,
    });

    return NextResponse.json({
      success: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue || 0),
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