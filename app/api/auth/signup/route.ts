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

function hasValidVerifiedEmailCookie(
  rawCookie: string | undefined,
  email: string,
  secret: string
): boolean {
  if (!rawCookie || !secret) return false;
  const parts = rawCookie.split(".");
  if (parts.length !== 2) return false;

  const [payloadPart, sigPart] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadPart)
    .digest("base64url");

  const a = Buffer.from(sigPart);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    ) as { email?: string; exp?: number };

    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return false;
    }
    return parsed.email?.toLowerCase().trim() === email;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const authSecret = process.env.AUTH_SECRET?.trim();
    if (!authSecret) {
      return NextResponse.json(
        {
          success: false,
          error: "সার্ভারে AUTH_SECRET সেট করা নেই।",
        },
        { status: 500 }
      );
    }

    const body = await req.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: "নাম, সঠিক ইমেইল এবং কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড আবশ্যক।",
        },
        { status: 400 }
      );
    }

    const isVerified = hasValidVerifiedEmailCookie(
      req.cookies.get("verified_signup_email")?.value,
      email,
      authSecret
    );

    if (!isVerified) {
      return NextResponse.json(
        {
          success: false,
          error: "আগে আপনার Gmail OTP ভেরিফাই করুন।",
        },
        { status: 403 }
      );
    }

    await dbConnect();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট তৈরি করা আছে।",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      provider: "email",
      verified: true,
      lastLoginAt: new Date(),
    });

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const token = createSignedSessionToken(
      {
        email: newUser.email,
        name: newUser.name,
        provider: "email",
        role: "Customer",
        exp: Date.now() + sevenDaysMs,
      },
      authSecret
    );

    const response = NextResponse.json(
      {
        success: true,
        message: "সাইনআপ সফল হয়েছে।",
        user: {
          id: newUser._id.toString(),
          name: newUser.name,
          email: newUser.email,
        },
      },
      { status: 201 }
    );

    response.cookies.set("verified_signup_email", "", {
      httpOnly: true,
      maxAge: 0,
      path: "/",
    });

    response.cookies.set("pending_signup", "", {
      httpOnly: true,
      maxAge: 0,
      path: "/",
    });

    response.cookies.set("auth_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("POST /api/auth/signup error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "সাইনআপ করতে সমস্যা হয়েছে।",
      },
      { status: 500 }
    );
  }
}