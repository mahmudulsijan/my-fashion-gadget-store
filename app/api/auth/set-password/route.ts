import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import User from "@/app/models/User";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const email = String(body?.email || "")
      .trim()
      .toLowerCase();
    const newPassword = String(body?.newPassword || "");

    if (!email || newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid email and password (min 6 chars) are required",
        },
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

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const now = new Date();

    const updatePayload = {
      password: hashedPassword,
      passwordHash: hashedPassword,
      hasPassword: true,
      passwordUpdatedAt: now.toISOString(),
      updatedAt: now,
    };

    const rawResult = await db
      .collection("users")
      .updateOne({ email }, { $set: updatePayload }, { upsert: false });

    await User.findOneAndUpdate(
      { email },
      { $set: updatePayload },
      { upsert: false }
    );

    if (rawResult.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "User account not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      hasPassword: true,
      message: "Password configured successfully",
    });
  } catch (err) {
    console.error("POST /api/auth/set-password error:", err);
    const detail =
      err instanceof Error ? err.message : String(err || "Unknown error");
    return NextResponse.json(
      { success: false, message: "Failed to save password", detail },
      { status: 500 }
    );
  }
}