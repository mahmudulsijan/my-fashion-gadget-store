import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { Coupon } from "@/app/models/Coupon";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const subtotal = Math.max(0, Number(body.subtotal) || 0);
    const deliveryCharge = Math.max(0, Number(body.deliveryCharge) || 0);
    const advancePaidNow = Math.max(
      0,
      Number(body.advancePaidNow ?? deliveryCharge) || 0
    );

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

    if (!coupon || !coupon.isActive) {
      return NextResponse.json(
        { success: false, message: "Invalid or inactive promo code." },
        { status: 404 }
      );
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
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

    let rawDiscount = 0;
    if (coupon.discountType === "percentage") {
      rawDiscount = (subtotal * Number(coupon.discountValue || 0)) / 100;
      if (
        typeof coupon.maxDiscountAmount === "number" &&
        coupon.maxDiscountAmount > 0
      ) {
        rawDiscount = Math.min(rawDiscount, coupon.maxDiscountAmount);
      }
    } else {
      rawDiscount = Number(coupon.discountValue || 0);
    }

    const discountAmount = Math.min(subtotal, Math.max(0, Math.round(rawDiscount)));
    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const totalPayable = discountedSubtotal + deliveryCharge;
    const remainingCodDue = Math.max(0, totalPayable - advancePaidNow);

    return NextResponse.json({
      success: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue || 0),
        discountAmount,
        discountedSubtotal,
        deliveryCharge,
        totalPayable,
        advancePaidNow,
        remainingCodDue,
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