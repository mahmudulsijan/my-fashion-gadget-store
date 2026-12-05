import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { connectDB as dbConnect } from "@/app/lib/mongodb";
import User from "@/app/models/User";

function createSignedSessionToken(
  payload: Record<string, unknown>,
  secret: string
): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

export async function POST(req: NextRequest) {
  try {
    const authSecret = process.env.AUTH_SECRET?.trim();
    if (!authSecret) {
      return NextResponse.json(
        { error: "সার্ভারে AUTH_SECRET সেট করা নেই।" },
        { status: 500 }
      );
    }

    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "ইমেইল এবং পাসওয়ার্ড আবশ্যক।" },
        { status: 400 }
      );
    }

    await dbConnect();

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return NextResponse.json(
        { error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    if (!user.password) {
      return NextResponse.json(
        {
          error:
            "এই ইমেইলটি Google দিয়ে নিবন্ধিত। অনুগ্রহ করে Google দিয়ে লগইন করুন অথবা পাসওয়ার্ড রিসেট করুন।",
        },
        { status: 400 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const token = createSignedSessionToken(
      {
        email: user.email,
        name: user.name,
        provider: user.provider || "email",
        role: "Customer",
        exp: Date.now() + sevenDaysMs,
      },
      authSecret
    );

    const response = NextResponse.json(
      {
        success: true,
        message: "লগইন সফল হয়েছে।",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          provider: user.provider || "email",
        },
      },
      { status: 200 }
    );

    response.cookies.set("auth_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "লগইন করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}