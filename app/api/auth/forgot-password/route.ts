import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { connectDB as dbConnect } from "@/app/lib/mongodb";
import User from "@/app/models/User";
import OtpCode from "@/app/models/OtpCode";

export async function POST(req: NextRequest) {
  try {
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        { error: "সার্ভারে SMTP_USER বা SMTP_PASS সেট করা নেই।" },
        { status: 500 }
      );
    }

    const { email } = await req.json();
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail) {
      return NextResponse.json(
        { error: "অনুগ্রহ করে আপনার ইমেইল ঠিকানা দিন।" },
        { status: 400 }
      );
    }

    await dbConnect();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (!existingUser) {
      return NextResponse.json(
        { error: "এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedCode = crypto.createHash("sha256").update(otp).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // ১০ মিনিট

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
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"MAVÉRON" <${smtpUser}>`,
      to: normalizedEmail,
      subject: "পাসওয়ার্ড রিসেট ভেরিফিকেশন কোড (OTP)",
      html: `
        <p>হ্যালো,</p>
        <p>আপনার পাসওয়ার্ড রিসেট করতে নিচের ৬ ডিজিটের ভেরিফিকেশন কোডটি ব্যবহার করুন:</p>
        <h2 style="letter-spacing: 4px;">${otp}</h2>
        <p>কোডটি ১০ মিনিট পর্যন্ত সক্রিয় থাকবে। আপনি না চেয়ে থাকলে ইমেইলটি উপেক্ষা করুন।</p>
      `,
    });

    return NextResponse.json(
      { message: "আপনার ইমেইলে ৬ ডিজিটের ভেরিফিকেশন কোড পাঠানো হয়েছে।" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Forgot password OTP error:", error);
    return NextResponse.json(
      { error: "ভেরিফিকেশন কোড পাঠাতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}