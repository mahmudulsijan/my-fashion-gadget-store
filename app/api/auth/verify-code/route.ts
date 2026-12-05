import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB as dbConnect } from "@/app/lib/mongodb";
import OtpCode from "@/app/models/OtpCode";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawCode = body?.code ?? body?.otp;
    const normalizedEmail = String(body?.email || "").toLowerCase().trim();

    if (!normalizedEmail || !rawCode) {
      return NextResponse.json(
        {
          success: false,
          message: "ইমেইল এবং ভেরিফিকেশন কোড আবশ্যক।",
          error: "ইমেইল এবং ভেরিফিকেশন কোড আবশ্যক।",
        },
        { status: 400 }
      );
    }

    await dbConnect();

    const otpRecord = await OtpCode.findOne({ identifier: normalizedEmail });

    if (!otpRecord || otpRecord.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        {
          success: false,
          message: "কোডটির মেয়াদ শেষ হয়ে গেছে বা পাওয়া যায়নি। আবার কোড পাঠান।",
          error: "কোডটির মেয়াদ শেষ হয়ে গেছে বা পাওয়া যায়নি। আবার কোড পাঠান।",
        },
        { status: 400 }
      );
    }

    if (otpRecord.attempts >= 5) {
      return NextResponse.json(
        {
          success: false,
          message: "অনেকবার ভুল কোড দেওয়া হয়েছে। অনুগ্রহ করে নতুন কোড পাঠান।",
          error: "অনেকবার ভুল কোড দেওয়া হয়েছে। অনুগ্রহ করে নতুন কোড পাঠান।",
        },
        { status: 429 }
      );
    }

    const incomingHash = crypto
      .createHash("sha256")
      .update(String(rawCode).trim())
      .digest("hex");

    const hashA = Buffer.from(incomingHash);
    const hashB = Buffer.from(otpRecord.code);
    const isCodeValid =
      hashA.length === hashB.length && crypto.timingSafeEqual(hashA, hashB);

    if (!isCodeValid) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return NextResponse.json(
        {
          success: false,
          message: "ভেরিফিকেশন কোডটি সঠিক নয়।",
          error: "ভেরিফিকেশন কোডটি সঠিক নয়।",
        },
        { status: 400 }
      );
    }

    await OtpCode.deleteOne({ _id: otpRecord._id });

    return NextResponse.json(
      {
        success: true,
        verified: true,
        message: "ইমেইল সফলভাবে ভেরিফাই হয়েছে।",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "কোড যাচাই করতে সমস্যা হয়েছে।",
        error: "কোড যাচাই করতে সমস্যা হয়েছে।",
      },
      { status: 500 }
    );
  }
}