import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { Coupon, DiscountType, ICoupon } from "@/app/models/Coupon";

function toRecord(doc: unknown): Record<string, unknown> {
  if (!doc || typeof doc !== "object") return {};
  const plain =
    typeof (doc as { toObject?: () => unknown }).toObject === "function"
      ? (doc as { toObject: () => unknown }).toObject()
      : doc;
  return plain as Record<string, unknown>;
}

function normalizeDiscountType(raw: unknown): DiscountType {
  const val = String(raw ?? "").trim().toLowerCase();
  if (val === "fixed" || val === "flat" || val === "amount") {
    return "fixed";
  }
  return "percentage";
}

function parseOptionalDate(raw: unknown): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  const str = String(raw).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const dt = new Date(`${str}T23:59:59.999`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function parseOptionalPositiveNumber(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

function formatCouponForAdmin(rawDoc: unknown) {
  const doc = toRecord(rawDoc);
  const id = String(doc._id ?? doc.id ?? "");
  const discountType = normalizeDiscountType(doc.discountType ?? doc.type);
  const discountValue = Number(doc.discountValue ?? doc.value ?? 0);
  const isActive =
    typeof doc.isActive === "boolean"
      ? doc.isActive
      : typeof doc.active === "boolean"
      ? doc.active
      : true;

  return {
    ...doc,
    _id: id,
    id,
    code: String(doc.code ?? "").trim().toUpperCase(),
    discountType,
    discountValue,
    // Keep compatibility with UI fields if read either way
    type: discountType === "percentage" ? "percent" : "fixed",
    value: discountValue,
    minOrderAmount: Number(doc.minOrderAmount ?? 0),
    maxDiscountAmount:
      doc.maxDiscountAmount !== undefined && doc.maxDiscountAmount !== null
        ? Number(doc.maxDiscountAmount)
        : null,
    isActive,
    active: isActive,
    expiresAt: doc.expiresAt
      ? new Date(String(doc.expiresAt)).toISOString().slice(0, 10)
      : "",
    usageLimit:
      doc.usageLimit !== undefined && doc.usageLimit !== null
        ? Number(doc.usageLimit)
        : null,
    usedCount: Number(doc.usedCount ?? 0),
  };
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const codeParam = searchParams.get("code")?.trim().toUpperCase();
    const includeAll = searchParams.get("all") === "1";

    if (codeParam) {
      const matched = await Coupon.findOne({ code: codeParam }).lean();
      if (!matched || !matched.isActive) {
        return NextResponse.json(
          { valid: false, message: "Invalid or inactive coupon code." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        valid: true,
        coupon: formatCouponForAdmin(matched),
      });
    }

    const query = includeAll ? {} : { isActive: true };
    const docs = await Coupon.find(query).sort({ createdAt: -1 }).lean();
    const coupons = docs.map((d) => formatCouponForAdmin(d));

    return NextResponse.json({ coupons });
  } catch (error) {
    console.error("GET /api/coupons error:", error);
    return NextResponse.json(
      { valid: false, coupons: [], message: "Failed to load coupons." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = toRecord(await req.json());
    const code = String(body.code ?? "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");

    if (!code) {
      return NextResponse.json(
        { ok: false, success: false, message: "Coupon code is required." },
        { status: 400 }
      );
    }

    const discountType = normalizeDiscountType(body.discountType ?? body.type);
    const discountValue = Number(body.discountValue ?? body.value ?? 0);

    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: "Valid discount value is required.",
        },
        { status: 400 }
      );
    }

    const minOrderAmount = Math.max(0, Number(body.minOrderAmount ?? 0) || 0);
    const maxDiscountAmount = parseOptionalPositiveNumber(
      body.maxDiscountAmount ?? body.maxDiscount
    );
    const usageLimit = parseOptionalPositiveNumber(body.usageLimit);
    const expiresAt = parseOptionalDate(body.expiresAt);
    const isActive =
      typeof body.isActive === "boolean"
        ? body.isActive
        : typeof body.active === "boolean"
        ? body.active
        : true;

    await connectDB();

    const updatePayload: Partial<ICoupon> = {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount: maxDiscountAmount ?? undefined,
      isActive,
      expiresAt,
      usageLimit,
    };

    const saved = await Coupon.findOneAndUpdate(
      { code },
      {
        $set: updatePayload,
        $setOnInsert: { usedCount: 0 },
      },
      { upsert: true, new: true, runValidators: true }
    ).lean();

    const allDocs = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    const coupons = allDocs.map((d) => formatCouponForAdmin(d));

    return NextResponse.json({
      ok: true,
      success: true,
      coupon: saved ? formatCouponForAdmin(saved) : null,
      coupons,
    });
  } catch (error) {
    console.error("POST /api/coupons error:", error);
    return NextResponse.json(
      { ok: false, success: false, message: "Failed to save coupon." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = toRecord(await req.json());
    const id = String(body.id ?? body._id ?? "").trim();
    const code = String(body.code ?? "").trim().toUpperCase();

    if (!id && !code) {
      return NextResponse.json(
        { ok: false, success: false, message: "Coupon id or code is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const filter = id ? { _id: id } : { code };
    const updateData: Record<string, unknown> = {};

    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
    } else if (typeof body.active === "boolean") {
      updateData.isActive = body.active;
    }

    if (typeof body.usedCount === "number" && body.usedCount >= 0) {
      updateData.usedCount = body.usedCount;
    }

    await Coupon.updateOne(filter, { $set: updateData });

    const allDocs = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    const coupons = allDocs.map((d) => formatCouponForAdmin(d));

    return NextResponse.json({ ok: true, success: true, coupons });
  } catch (error) {
    console.error("PATCH /api/coupons error:", error);
    return NextResponse.json(
      { ok: false, success: false, message: "Failed to update coupon." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = String(searchParams.get("id") ?? "").trim();
    const code = String(searchParams.get("code") ?? "").trim().toUpperCase();

    if (!id && !code) {
      return NextResponse.json(
        { ok: false, success: false, message: "Coupon id or code is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const filter = id ? { _id: id } : { code };
    await Coupon.deleteOne(filter);

    const allDocs = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    const coupons = allDocs.map((d) => formatCouponForAdmin(d));

    return NextResponse.json({ ok: true, success: true, coupons });
  } catch (error) {
    console.error("DELETE /api/coupons error:", error);
    return NextResponse.json(
      { ok: false, success: false, message: "Failed to delete coupon." },
      { status: 500 }
    );
  }
}