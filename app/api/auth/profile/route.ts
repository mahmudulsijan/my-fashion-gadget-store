import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB as dbConnect } from "@/app/lib/mongodb";

export async function PATCH(req: NextRequest) {
  try {
    await dbConnect();

    const body = await req.json();
    const { email, name, phone, district, address } = body;

    if (!email || !String(email).trim()) {
      return NextResponse.json(
        { success: false, message: "Email is required" },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const updateFields: Record<string, string> = {};
    if (typeof name === "string") updateFields.name = name.trim();
    if (typeof phone === "string") updateFields.phone = phone.trim();
    if (typeof district === "string") updateFields.district = district.trim();
    if (typeof address === "string") updateFields.address = address.trim();

    const db = mongoose.connection.db;
    if (!db) {
      return NextResponse.json(
        { success: false, message: "Database not connected" },
        { status: 500 }
      );
    }

    // সাধারণত কাস্টমার ডাটা customers/users কালেকশনে থাকে
    const candidateCollections = ["customers", "users"];
    let updatedDoc: Record<string, unknown> | null = null;

    for (const colName of candidateCollections) {
      const exists = await db.listCollections({ name: colName }).hasNext();
      if (!exists) continue;

      const doc = await db.collection(colName).findOneAndUpdate(
        { email: normalizedEmail },
        { $set: { ...updateFields, updatedAt: new Date() } },
        { returnDocument: "after" }
      );

      if (doc) {
        updatedDoc = doc as Record<string, unknown>;
        break;
      }
    }

    // কালেকশনে ডকুমেন্ট না থাকলে customers কালেকশনে upsert করে তৈরি করবে
    if (!updatedDoc) {
      const upserted = await db.collection("customers").findOneAndUpdate(
        { email: normalizedEmail },
        {
          $set: {
            email: normalizedEmail,
            ...updateFields,
            updatedAt: new Date(),
          },
          $setOnInsert: {
            createdAt: new Date(),
          },
        },
        { upsert: true, returnDocument: "after" }
      );

      if (upserted) {
        updatedDoc = upserted as Record<string, unknown>;
      }
    }

    if (!updatedDoc) {
      return NextResponse.json(
        { success: false, message: "Failed to save profile" },
        { status: 500 }
      );
    }

    const { password, passwordHash, ...safeUser } = updatedDoc;

    return NextResponse.json({
      success: true,
      user: {
        ...safeUser,
        _id: updatedDoc._id ? String(updatedDoc._id) : undefined,
      },
    });
  } catch (error: unknown) {
    console.error("PATCH /api/auth/profile error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update profile";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}