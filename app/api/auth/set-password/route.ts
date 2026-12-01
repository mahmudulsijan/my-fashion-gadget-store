import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/app/lib/mongodb";
import mongoose from "mongoose";

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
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

    const usersCollection = db.collection("users");
    const passwordHash = hashPassword(newPassword);

    const result = await usersCollection.updateOne(
      { email },
      {
        $set: {
          passwordHash,
          hasPassword: true,
          passwordUpdatedAt: new Date().toISOString(),
        },
      },
      { upsert: false }
    );

    if (result.matchedCount === 0) {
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
    return NextResponse.json(
      { success: false, message: "Failed to save password" },
      { status: 500 }
    );
  }
}