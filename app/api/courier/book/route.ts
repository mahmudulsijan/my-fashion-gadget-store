import { NextRequest, NextResponse } from "next/server";
import { hasAdminAccess } from "@/app/lib/adminAuth";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length >= 13) {
    return "0" + digits.slice(3, 13);
  }
  return digits.slice(0, 11);
}

function formatPathaoError(data: Record<string, unknown>, fallback: string): string {
  if (data?.errors && typeof data.errors === "object") {
    const details = Object.values(data.errors as Record<string, unknown>)
      .flat()
      .map((v) => String(v))
      .filter(Boolean)
      .join(", ");
    if (details) return details;
  }
  return typeof data?.message === "string" && data.message.trim()
    ? data.message.trim()
    : fallback;
}

async function getPathaoAccessToken() {
  const baseUrl = (
    process.env.PATHAO_BASE_URL ||
    process.env.PATHAO_BASE_UR ||
    "https://api-hermes.pathao.com"
  )
    .trim()
    .replace(/\/+$/, "");

  const clientId = process.env.PATHAO_CLIENT_ID?.trim();
  const clientSecret = process.env.PATHAO_CLIENT_SECRET?.trim();
  const username = process.env.PATHAO_USERNAME?.trim();
  const password = process.env.PATHAO_PASSWORD?.trim();

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error(
      "PATHAO_CLIENT_ID, PATHAO_CLIENT_SECRET, PATHAO_USERNAME বা PATHAO_PASSWORD .env ফাইলে পাওয়া যায়নি।"
    );
  }

  const tokenRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "password",
      username,
      password,
    }),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));

  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(
      formatPathaoError(tokenData, "Pathao access token সংগ্রহ করা যায়নি।")
    );
  }

  return { baseUrl, token: String(tokenData.access_token) };
}

export async function POST(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const provider = String(body?.provider || "SF").trim();

    const orderId = String(body?.orderId || "").trim();
    const customerName = String(body?.customerName || "").trim();
    const phone = normalizePhone(String(body?.phone || ""));
    const address = String(body?.address || "").trim();
    const codAmount = Math.max(0, Number(body?.codAmount) || 0);
    const note = String(body?.note || "").trim();

    if (!orderId || !customerName || phone.length < 11 || !address) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Order ID, customer name, valid 11-digit phone, and address are required",
        },
        { status: 400 }
      );
    }

    if (provider === "SF") {
      const apiKey = process.env.STEADFAST_API_KEY?.trim();
      const secretKey = process.env.STEADFAST_SECRET_KEY?.trim();

      if (!apiKey || !secretKey) {
        return NextResponse.json(
          {
            success: false,
            message:
              "STEADFAST_API_KEY বা STEADFAST_SECRET_KEY .env ফাইলে পাওয়া যায়নি। সার্ভার রিস্টার্ট করে আবার চেষ্টা করুন।",
          },
          { status: 400 }
        );
      }

      const invoiceCode = `ORD-${orderId.slice(-6).toUpperCase()}-${Date.now()
        .toString()
        .slice(-4)}`;

      const sfRes = await fetch(
        "https://portal.packzy.com/api/v1/create_order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Api-Key": apiKey,
            "Secret-Key": secretKey,
          },
          body: JSON.stringify({
            invoice: invoiceCode,
            recipient_name: customerName.slice(0, 100),
            recipient_phone: phone,
            recipient_address: address.slice(0, 250),
            cod_amount: codAmount,
            note: (note || `Order #${orderId.slice(-6)}`).slice(0, 200),
          }),
        }
      );

      const sfData = await sfRes.json().catch(() => ({}));

      if (!sfRes.ok || sfData?.status !== 200 || !sfData?.consignment) {
        return NextResponse.json(
          {
            success: false,
            message:
              sfData?.message ||
              "Steadfast Courier-এ পার্সেল বুক করা যায়নি। API Key/Secret বা ব্যালেন্স চেক করুন।",
            raw: sfData,
          },
          { status: 400 }
        );
      }

      const trackingCode = String(
        sfData.consignment.tracking_code ||
          sfData.consignment.consignment_id ||
          ""
      ).trim();

      return NextResponse.json({
        success: true,
        courierName: "Steadfast Courier",
        trackingCode,
        consignmentId: sfData.consignment.consignment_id,
        raw: sfData,
      });
    }

    if (provider === "Pathao") {
      const storeId = Number(process.env.PATHAO_STORE_ID);
      if (!storeId) {
        return NextResponse.json(
          {
            success: false,
            message:
              "PATHAO_STORE_ID .env ফাইলে পাওয়া যায়নি। সার্ভার রিস্টার্ট করে আবার চেষ্টা করুন।",
          },
          { status: 400 }
        );
      }

      const { baseUrl, token } = await getPathaoAccessToken();

      const merchantOrderId = `ORD-${orderId.slice(-6).toUpperCase()}-${Date.now()
        .toString()
        .slice(-4)}`;

      const pathaoRes = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          store_id: storeId,
          merchant_order_id: merchantOrderId,
          recipient_name: customerName.slice(0, 100),
          recipient_phone: phone,
          recipient_address: address.slice(0, 250),
          delivery_type: 48,
          item_type: 2,
          item_quantity: 1,
          item_weight: 0.5,
          amount_to_collect: codAmount,
          item_description: (note || `Order #${orderId.slice(-6)}`).slice(
            0,
            200
          ),
        }),
      });

      const pathaoData = await pathaoRes.json().catch(() => ({}));
      const consignmentId = String(
        pathaoData?.data?.consignment_id || pathaoData?.consignment_id || ""
      ).trim();

      if (!pathaoRes.ok || !consignmentId) {
        return NextResponse.json(
          {
            success: false,
            message: formatPathaoError(
              pathaoData,
              "Pathao Courier-এ পার্সেল বুক করা যায়নি। Credentials বা Store ID চেক করুন।"
            ),
            raw: pathaoData,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        courierName: "Pathao Courier",
        trackingCode: consignmentId,
        consignmentId,
        raw: pathaoData,
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unsupported courier provider",
      },
      { status: 400 }
    );
  } catch (err: unknown) {
    console.error("POST /api/courier/book error:", err);
    const message =
      err instanceof Error ? err.message : "Courier booking server error";
    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 500 }
    );
  }
}