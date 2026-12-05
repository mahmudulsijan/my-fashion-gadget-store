import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { connectDB as dbConnect } from "@/app/lib/mongodb";
import User from "@/app/models/User";
import OtpCode from "@/app/models/OtpCode";

function signResetToken(email: string, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      purpose: "password-reset",
      exp: Date.now() + 10 * 60 * 1000, // ১০ মিনিট
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

function verifyResetToken(
  rawToken: string | undefined,
  secret: string
): string | null {
  if (!rawToken || !secret) return null;
  const parts = rawToken.split(".");
  if (parts.length !== 2) return null;

  const [payloadPart, sigPart] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadPart)
    .digest("base64url");

  const a = Buffer.from(sigPart);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    ) as { email?: string; purpose?: string; exp?: number };

    if (parsed.purpose !== "password-reset") return null;
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) return null;
    return parsed.email ? parsed.email.toLowerCase().trim() : null;
  } catch {
    return null;
  }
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

    const body = await req.json();
    const action = String(body?.action || "");
    const normalizedEmail = String(body?.email || "").trim().toLowerCase();

    await dbConnect();

    // ১) প্রথমে OTP যাচাই করা
    if (action === "verify-otp") {
      const code = String(body?.code || "").trim();
      if (!normalizedEmail || !code) {
        return NextResponse.json(
          { error: "ইমেইল এবং ৬ ডিজিটের কোড আবশ্যক।" },
          { status: 400 }
        );
      }

      const otpRecord = await OtpCode.findOne({ identifier: normalizedEmail });
      if (!otpRecord || otpRecord.expiresAt.getTime() < Date.now()) {
        return NextResponse.json(
          { error: "কোডটির মেয়াদ শেষ হয়ে গেছে বা পাওয়া যায়নি। নতুন কোড পাঠান।" },
          { status: 400 }
        );
      }

      if (otpRecord.attempts >= 5) {
        return NextResponse.json(
          { error: "অনেকবার ভুল কোড দেওয়া হয়েছে। নতুন কোড পাঠান।" },
          { status: 429 }
        );
      }

      const incomingHash = crypto
        .createHash("sha256")
        .update(code)
        .digest("hex");

      const hashA = Buffer.from(incomingHash);
      const hashB = Buffer.from(otpRecord.code);
      const isValid =
        hashA.length === hashB.length && crypto.timingSafeEqual(hashA, hashB);

      if (!isValid) {
        otpRecord.attempts += 1;
        await otpRecord.save();
        return NextResponse.json(
          { error: "ভেরিফিকেশন কোডটি সঠিক নয়।" },
          { status: 400 }
        );
      }

      await OtpCode.deleteOne({ _id: otpRecord._id });

      const resetToken = signResetToken(normalizedEmail, authSecret);
      const response = NextResponse.json(
        {
          verified: true,
          resetToken,
          message: "ইমেইল যাচাই সম্পন্ন হয়েছে। এখন নতুন পাসওয়ার্ড সেট করুন।",
        },
        { status: 200 }
      );

      response.cookies.set("reset_verified", resetToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 10,
        path: "/",
      });

      return response;
    }

    // ২) OTP ভেরিফাই হয়ে থাকলে নতুন পাসওয়ার্ড সেট করা
    if (action === "reset-password") {
      const newPassword = String(body?.newPassword || "");
      const bodyToken = String(body?.resetToken || "");
      const cookieToken = req.cookies.get("reset_verified")?.value;

      const verifiedEmail =
        verifyResetToken(cookieToken, authSecret) ||
        verifyResetToken(bodyToken, authSecret);

      if (
        !verifiedEmail ||
        (normalizedEmail && verifiedEmail !== normalizedEmail)
      ) {
        return NextResponse.json(
          {
            error:
              "পাসওয়ার্ড পরিবর্তন করার আগে অবশ্যই OTP দিয়ে ইমেইল ভেরিফাই করতে হবে।",
          },
          { status: 401 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" },
          { status: 400 }
        );
      }

      const user = await User.findOne({ email: verifiedEmail });
      if (!user) {
        return NextResponse.json(
          { error: "ইউজার অ্যাকাউন্ট পাওয়া যায়নি।" },
          { status: 404 }
        );
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      user.password = passwordHash;
      await user.save();

      const response = NextResponse.json(
        {
          success: true,
          message: "নতুন পাসওয়ার্ড সফলভাবে সেট করা হয়েছে। এখন লগইন করতে পারেন।",
        },
        { status: 200 }
      );

      response.cookies.set("reset_verified", "", {
        httpOnly: true,
        maxAge: 0,
        path: "/",
      });

      response.cookies.set("auth_session", "", {
        httpOnly: true,
        maxAge: 0,
        path: "/",
      });

      return response;
    }

    return NextResponse.json({ error: "অবৈধ রিকোয়েস্ট।" }, { status: 400 });
  } catch (error) {
    console.error("Reset password with OTP error:", error);
    return NextResponse.json(
      { error: "পাসওয়ার্ড রিসেট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}