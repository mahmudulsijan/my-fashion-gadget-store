// app/api/coupons/route.ts (GET)
import { NextResponse } from "next/server";
// আপনার shared store বা DB থেকে কুপন আনুন

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const codeParam = searchParams.get("code")?.trim().toUpperCase();

  // ধরুন allCoupons আপনি DB বা shared store থেকে পেলেন
  const allCoupons: Coupon[] = []; // <-- এখানে আপনার shared coupons source দিন

  const activeCoupons = allCoupons.filter(
    (c) => String(c.status).toLowerCase() === "active"
  );

  if (codeParam) {
    const matched = activeCoupons.find(
      (c) => String(c.code).trim().toUpperCase() === codeParam
    );
    if (!matched) {
      return NextResponse.json(
        { valid: false, message: "Invalid or inactive coupon code." },
        { status: 404 }
      );
    }
    return NextResponse.json({ valid: true, coupon: matched });
  }

  return NextResponse.json({ coupons: activeCoupons });
}