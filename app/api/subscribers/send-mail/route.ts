import { NextRequest, NextResponse } from "next/server";
import { hasAdminAccess } from "@/app/lib/adminAuth";

const DEFAULT_SENDER = "maveron.store@gmail.com";

export async function POST(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin"])) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized: Admin access required",
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const recipients = Array.isArray(body?.recipients)
      ? body.recipients
          .map((e: unknown) => String(e || "").trim().toLowerCase())
          .filter((e: string) => e.includes("@"))
      : [];

    const subject = String(body?.subject || "").trim();
    const message = String(body?.message || "").trim();
    const fromEmail =
      String(body?.from || "").trim() ||
      process.env.SMTP_FROM ||
      process.env.GMAIL_USER ||
      DEFAULT_SENDER;

    if (recipients.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "At least one valid subscriber email is required",
        },
        { status: 400 }
      );
    }

    if (!subject || !message) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject and message are required",
        },
        { status: 400 }
      );
    }

    const smtpUser =
      process.env.SMTP_USER || process.env.GMAIL_USER || DEFAULT_SENDER;
    const smtpPass =
      process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "";

    if (!smtpPass) {
      return NextResponse.json(
        {
          success: false,
          useMailtoFallback: true,
          message:
            "SMTP password not configured on server; opening company mail client fallback",
        },
        { status: 200 }
      );
    }

    // Dynamic import so builds never fail even if nodemailer is not installed
    const nodemailerModule = await import("nodemailer").catch(() => null);
    if (!nodemailerModule?.default) {
      return NextResponse.json(
        {
          success: false,
          useMailtoFallback: true,
          message: "nodemailer not installed; opening mail client fallback",
        },
        { status: 200 }
      );
    }

    const transporter = nodemailerModule.default.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"MAVÉRON" <${fromEmail}>`,
      to: fromEmail,
      bcc: recipients,
      subject,
      text: `${message}\n\n--\nMAVÉRON (${fromEmail})`,
    });

    return NextResponse.json({
      success: true,
      sentCount: recipients.length,
      message: `Sent email to ${recipients.length} subscriber(s)`,
    });
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Failed to send subscriber email";
    console.error("POST /api/subscribers/send-mail error:", err);
    return NextResponse.json(
      {
        success: false,
        useMailtoFallback: true,
        message: errorMsg,
      },
      { status: 500 }
    );
  }
}