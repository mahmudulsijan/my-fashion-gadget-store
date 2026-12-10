type AdminNotifyType = "NEW_ORDER" | "PAYMENT_SUBMITTED";

type AdminNotifyPayload = {
  type: AdminNotifyType;
  orderId: string;
  customerName: string;
  phone?: string;
  amount: number;
  paymentMethod?: string;
  trxId?: string;
  itemsSummary?: string;
  actionUrl?: string;
};

export async function sendAdminAlert(payload: AdminNotifyPayload) {
  const topic = process.env.NTFY_TOPIC?.trim();
  const serverUrl = (
    process.env.NTFY_SERVER_URL || "https://ntfy.sh"
  ).replace(/\/+$/, "");

  if (!topic) return;

  const title =
    payload.type === "PAYMENT_SUBMITTED"
      ? `Payment Update - BDT ${payload.amount}`
      : `New Order - BDT ${payload.amount}`;

  const lines = [
    `Order ID: ${payload.orderId}`,
    `Customer: ${payload.customerName}`,
    payload.phone ? `Phone: ${payload.phone}` : null,
    `Amount: ৳${payload.amount}`,
    payload.paymentMethod ? `Method: ${payload.paymentMethod}` : null,
    payload.trxId ? `TrxID: ${payload.trxId}` : null,
    payload.itemsSummary ? `Items: ${payload.itemsSummary}` : null,
  ].filter(Boolean);

  const headers: Record<string, string> = {
    Title: title,
    Priority: payload.type === "PAYMENT_SUBMITTED" ? "high" : "urgent",
    Tags:
      payload.type === "PAYMENT_SUBMITTED"
        ? "credit_card,money_with_wings"
        : "shopping_bags,bell",
  };

  if (payload.actionUrl) {
    headers.Click = payload.actionUrl;
  }

  try {
    const res = await fetch(`${serverUrl}/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers,
      body: lines.join("\n"),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[notifyAdmin] ntfy non-OK response:", res.status, errText);
    }
  } catch (err) {
    console.error("[notifyAdmin] ntfy fetch failed:", err);
  }
}