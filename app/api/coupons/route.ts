import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import mongoose from "mongoose";

export interface CouponItem {
  _id?: string;
  id?: string;
  code: string;
  status?: string;
  active?: boolean;
  discountType?: string;
  discountValue?: number;
  minOrderAmount?: number;
  expiresAt?: string;
  [key: string]: unknown;
}

async function loadAllCoupons(): Promise<CouponItem[]> {
  const globalForCoupons = globalThis as typeof globalThis & {
    __maveronCouponsStore?: CouponItem[];
  };

  // ১. MongoDB কানেকশন থাকলে coupons কালেকশন থেকে কুপন আনা
  if (process.env.MONGODB_URI) {
    try {
      await connectDB();
      if (Number(mongoose.connection.readyState) === 1 && mongoose.connection.db) {
        const docs = await mongoose.connection.db
          .collection("coupons")
          .find({})
          .toArray();

        if (Array.isArray(docs) && docs.length > 0) {
          const normalized = docs.map((doc) => ({
            ...doc,
            _id: doc._id ? String(doc._id) : undefined,
            id: typeof doc.id === "string" ? doc.id : doc._id ? String(doc._id) : undefined,
            code: String(doc.code || "").trim().toUpperCase(),
            status:
              typeof doc.status === "string"
                ? doc.status
                : doc.active === false
                ? "inactive"
                : "active",
          })) as CouponItem[];

          globalForCoupons.__maveronCouponsStore = normalized;
          return normalized;
        }
      }
    } catch {
      // DB পাওয়া না গেলে মেমরি/ফাইল ফলব্যাকে যাবে
    }
  }

  // ২. লোকাল ফাইল (.data/coupons.json) থাকলে সেখান থেকে কুপন আনা
  try {
    const { promises: fs } = await import("fs");
    const path = await import("path");
    const couponsFile = path.join(process.cwd(), ".data", "coupons.json");
    const raw = await fs.readFile(couponsFile, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      globalForCoupons.__maveronCouponsStore = parsed;
      return parsed as CouponItem[];
    }
  } catch {
    // ফাইল না থাকলে ইগনোর করবে
  }

  // ৩. সর্বশেষ মেমরি স্টোর
  return Array.isArray(globalForCoupons.__maveronCouponsStore)
    ? globalForCoupons.__maveronCouponsStore
    : [];
}

function isCouponActive(coupon: CouponItem): boolean {
  if (typeof coupon.active === "boolean") {
    return coupon.active;
  }
  const normalizedStatus = String(coupon.status ?? "active").trim().toLowerCase();
  return normalizedStatus === "active" || normalizedStatus === "enabled";
}


export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const codeParam = searchParams.get("code")?.trim().toUpperCase();

    const allCoupons = await loadAllCoupons();
    const activeCoupons = allCoupons.filter(isCouponActive);

    if (codeParam) {
      const matched = activeCoupons.find(
        (c) => String(c.code || "").trim().toUpperCase() === codeParam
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
  } catch (error) {
    console.error("GET /api/coupons error:", error);
    return NextResponse.json(
      { valid: false, coupons: [], message: "Failed to load coupons." },
      { status: 500 }
    );
  }
}