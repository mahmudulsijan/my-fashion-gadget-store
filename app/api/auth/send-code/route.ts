import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { connectDB as dbConnect } from "@/app/lib/mongodb";
import User from "@/app/models/User";
import OtpCode from "@/app/models/OtpCode";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const normalizedEmail = String(body?.email || "").toLowerCase().trim();

    if (!name || !normalizedEmail) {
      return NextResponse.json(
        {
          success: false,
          message: "নাম এবং ইমেইল আবশ্যক।",
          error: "নাম এবং ইমেইল আবশ্যক।",
        },
        { status: 400 }
      );
    }

    await dbConnect();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট তৈরি করা আছে।",
          error: "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট তৈরি করা আছে।",
        },
        { status: 409 }
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedCode = crypto.createHash("sha256").update(otp).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OtpCode.findOneAndUpdate(
      { identifier: normalizedEmail },
      {
        identifier: normalizedEmail,
        code: hashedCode,
        expiresAt,
        attempts: 0,
      },
      { upsert: true, new: true }
    );

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Mavéron Store" <${process.env.SMTP_USER}>`,
      to: normalizedEmail,
      subject: "আপনার সাইনআপ ভেরিফিকেশন কোড (OTP)",
      html: `
        <p>হ্যালো ${name},</p>
        <p>আপনার অ্যাকাউন্ট ভেরিফাই করতে নিচের ৬ ডিজিটের কোডটি ব্যবহার করুন:</p>
        <h2 style="letter-spacing: 4px;">${otp}</h2>
        <p>কোডটি ১০ মিনিট পর্যন্ত সক্রিয় থাকবে।</p>
      `,
    });

    const authSecret = process.env.AUTH_SECRET?.trim();
    const response = NextResponse.json(
      {
        success: true,
        message: "আপনার ইমেইলে ৬ ডিজিটের ভেরিফিকেশন কোড পাঠানো হয়েছে।",
      },
      { status: 200 }
    );

    if (authSecret) {
      const pendingPayload = Buffer.from(
        JSON.stringify({
          name,
          email: normalizedEmail,
          exp: Date.now() + 10 * 60 * 1000,
        }),
        "utf8"
      ).toString("base64url");

      const pendingSig = crypto
        .createHmac("sha256", authSecret)
        .update(pendingPayload)
        .digest("base64url");

      response.cookies.set("pending_signup", `${pendingPayload}.${pendingSig}`, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 10,
        path: "/",
      });
    }

    return response;
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "ভেরিফিকেশন কোড পাঠাতে সমস্যা হয়েছে।",
        error: "ভেরিফিকেশন কোড পাঠাতে সমস্যা হয়েছে।",
      },
      { status: 500 }
    );
  }
}