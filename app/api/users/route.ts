import { NextRequest, NextResponse } from "next/server";
import mongoose, { Schema, Model } from "mongoose";
import { connectDB } from "@/app/lib/mongodb";

interface IUser {
  name: string;
  email: string;
  phone?: string;
  provider: string;
  password?: string;
  passwordHash?: string;
  hasPassword?: boolean;
  district?: string;
  address?: string;
  verified?: boolean;
  lastLoginAt?: Date;
  lastActiveAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, trim: true },
    provider: { type: String, default: "email", trim: true },
    password: { type: String, select: false },
    passwordHash: { type: String, select: false },
    hasPassword: { type: Boolean, default: false },
    district: { type: String, trim: true },
    address: { type: String, trim: true },
    verified: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: Date.now },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);

// অ্যাডমিন প্যানেলে সব লগইন/রেজিস্টার ইউজার আনার জন্য
export async function GET() {
  try {
    await connectDB();
    const users = await User.find({})
      .sort({ lastActiveAt: -1, lastLoginAt: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error("GET /api/users error:", error);
    const detail =
      error instanceof Error ? error.message : String(error || "Unknown error");
    return NextResponse.json(
      {
        success: false,
        message: "ইউজার লিস্ট লোড করতে সমস্যা হয়েছে",
        detail,
      },
      { status: 500 }
    );
  }
}

// ইউজার লগইন বা রেজিস্টার বা অ্যাক্টিভিটি পিং করলে MongoDB-তে upsert/save করার জন্য
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const email = String(body?.email || "")
      .trim()
      .toLowerCase();
    if (!email) {
      return NextResponse.json(
        { success: false, message: "ইমেইল আবশ্যক" },
        { status: 400 }
      );
    }

    const db = mongoose.connection.db;
    if (!db) {
      return NextResponse.json(
        { success: false, message: "Database connection unavailable" },
        { status: 500 }
      );
    }

    const now = new Date();
    const activeTime = body?.lastActiveAt ? new Date(body.lastActiveAt) : now;
    const validActiveTime = Number.isNaN(activeTime.getTime())
      ? now
      : activeTime;

    const touchOnly = Boolean(body?.touchOnly);
    const fallbackName =
      String(body?.name || "").trim() || email.split("@")[0] || "Customer";

    const updateFields: Record<string, unknown> = {
      lastActiveAt: validActiveTime,
      updatedAt: now,
    };

    const setOnInsertFields: Record<string, unknown> = {
      email,
      createdAt: now,
    };

    if (!touchOnly) {
      const provider = String(body?.provider || "email").trim();
      const phone =
        typeof body?.phone === "string" ? body.phone.trim() : undefined;
      const district =
        typeof body?.district === "string" ? body.district.trim() : undefined;
      const address =
        typeof body?.address === "string" ? body.address.trim() : undefined;
      const verified =
        typeof body?.verified === "boolean" ? body.verified : true;

      updateFields.name = fallbackName;
      updateFields.provider = provider;
      updateFields.verified = verified;
      updateFields.lastLoginAt = now;

      if (phone !== undefined) updateFields.phone = phone;
      if (district !== undefined) updateFields.district = district;
      if (address !== undefined) updateFields.address = address;
    } else {
      setOnInsertFields.name = fallbackName;
      setOnInsertFields.lastLoginAt = now;
    }

    const res = await db.collection("users").findOneAndUpdate(
      { email },
      {
        $set: updateFields,
        $setOnInsert: setOnInsertFields,
      },
      { upsert: true, returnDocument: "after" }
    );

    const doc =
      res && typeof res === "object" && "value" in res
        ? (res.value as Record<string, unknown> | null)
        : (res as Record<string, unknown> | null);

    const savedUser = doc
      ? {
          ...doc,
          _id: doc._id ? String(doc._id) : undefined,
        }
      : null;

    return NextResponse.json({
      success: true,
      user: savedUser,
    });
  } catch (error) {
    console.error("POST /api/users error:", error);
    const detail =
      error instanceof Error ? error.message : String(error || "Unknown error");
    return NextResponse.json(
      {
        success: false,
        message: "ইউজার তথ্য সেভ করতে সমস্যা হয়েছে",
        detail,
      },
      { status: 500 }
    );
  }
}

// অ্যাডমিন থেকে ইউজার ডিলিট করার জন্য (/api/users?id=... বা ?email=...)
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const email = searchParams.get("email");

    if (!id && !email) {
      return NextResponse.json(
        { success: false, message: "id অথবা email প্রয়োজন" },
        { status: 400 }
      );
    }

    const deleted = id
      ? await User.findByIdAndDelete(id)
      : await User.findOneAndDelete({ email: email!.trim().toLowerCase() });

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "ইউজার পাওয়া যায়নি" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "ইউজার ডিলিট করা হয়েছে",
    });
  } catch (error) {
    console.error("DELETE /api/users error:", error);
    const detail =
      error instanceof Error ? error.message : String(error || "Unknown error");
    return NextResponse.json(
      {
        success: false,
        message: "ইউজার ডিলিট করতে সমস্যা হয়েছে",
        detail,
      },
      { status: 500 }
    );
  }
}