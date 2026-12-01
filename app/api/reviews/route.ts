import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { hasAdminAccess } from "@/app/lib/adminAuth";

const ALLOWED_REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
type ReviewStatus = (typeof ALLOWED_REVIEW_STATUSES)[number];

const ReviewSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    comment: { type: String, required: true, trim: true },
    photo: { type: String },
    status: {
      type: String,
      enum: ALLOWED_REVIEW_STATUSES,
      default: "pending",
    },
    approvedAt: { type: String },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  { collection: "reviews" }
);

const ReviewModel =
  mongoose.models.Review || mongoose.model("Review", ReviewSchema);

function normalizeStatus(rawStatus: unknown): ReviewStatus {
  const val = String(rawStatus || "").trim().toLowerCase();
  if (val === "approved") return "approved";
  if (val === "rejected") return "rejected";
  return "pending";
}

function formatReview(doc: any) {
  return {
    id: String(doc._id),
    productId: doc.productId ? String(doc.productId).trim() : "",
    name: String(doc.name || ""),
    email: doc.email ? String(doc.email) : undefined,
    rating: Number(doc.rating) || 5,
    comment: String(doc.comment || ""),
    photo: doc.photo ? String(doc.photo) : undefined,
    status: normalizeStatus(doc.status),
    approvedAt: doc.approvedAt || null,
    createdAt: doc.createdAt || null,
  };
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const productId = String(req.nextUrl.searchParams.get("productId") || "").trim();
    const includeAll =
      req.nextUrl.searchParams.get("all") === "true" &&
      hasAdminAccess(req, ["admin", "staff"]);

    const baseConditions: Record<string, unknown>[] = [];

    if (productId) {
      baseConditions.push({ productId });
    } else if (!includeAll) {
      baseConditions.push({
        productId: { $exists: true, $nin: ["", null] },
      });
    }

    if (!includeAll) {
      baseConditions.push({ status: "approved" });
    }

    const query =
      baseConditions.length > 0 ? { $and: baseConditions } : {};

    const docs = await ReviewModel.find(query).sort({ createdAt: -1 }).lean();
    const reviews = docs
      .map(formatReview)
      .filter((r) => Boolean(r.productId));

    return NextResponse.json({ success: true, reviews });
  } catch (err) {
    console.error("GET /api/reviews error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load reviews" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const productId = String(body?.productId || "").trim();
    const name = String(body?.name || "").trim();
    const email = body?.email ? String(body.email).trim().toLowerCase() : undefined;
    const comment = String(body?.comment || "").trim();
    const rating = Math.min(5, Math.max(1, Number(body?.rating) || 5));

    if (!productId) {
      return NextResponse.json(
        { success: false, message: "Product ID is required" },
        { status: 400 }
      );
    }

    if (!name || !comment) {
      return NextResponse.json(
        { success: false, message: "Name and comment are required" },
        { status: 400 }
      );
    }

    const created = await ReviewModel.create({
      productId,
      name,
      email,
      rating,
      comment,
      photo: body?.photo ? String(body.photo) : undefined,
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      review: formatReview(created.toObject()),
    });
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to save review" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin or Staff access required" },
        { status: 401 }
      );
    }

    await connectDB();
    const body = await req.json();
    const id = String(
      body?.id || req.nextUrl.searchParams.get("id") || ""
    ).trim();
    const nextStatus = String(body?.status || "")
      .trim()
      .toLowerCase();

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Review id is required" },
        { status: 400 }
      );
    }

    if (!ALLOWED_REVIEW_STATUSES.includes(nextStatus as ReviewStatus)) {
      return NextResponse.json(
        { success: false, message: "Invalid review status" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid review id format" },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
      ...(nextStatus === "approved"
        ? { approvedAt: new Date().toISOString() }
        : { approvedAt: null }),
    };

    const updated = await ReviewModel.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Review not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      review: formatReview(updated),
    });
  } catch (err) {
    console.error("PATCH /api/reviews error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to update review" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin or Staff access required" },
        { status: 401 }
      );
    }

    await connectDB();
    const id = String(req.nextUrl.searchParams.get("id") || "").trim();

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Review id is required" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid review id format" },
        { status: 400 }
      );
    }

    const deleted = await ReviewModel.findByIdAndDelete(id).lean();

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Review not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err) {
    console.error("DELETE /api/reviews error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete review" },
      { status: 500 }
    );
  }
}