import mongoose from "mongoose";
import Product from "@/app/models/Product";
import StockLedger from "@/app/models/StockLedger";

export async function applyDeliveredOrderStockDeduction(order: any) {
  if (!order || order.stockDeducted) {
    return { updated: false };
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const refCode =
    order.orderId || order.courierTrackingCode || String(order._id || "");

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity || 0));
    if (!qty) continue;

    let product: any = null;
    if (item.productId && mongoose.Types.ObjectId.isValid(String(item.productId))) {
      product = await Product.findById(String(item.productId));
    }
    if (!product && item.name) {
      product = await Product.findOne({ name: String(item.name).trim() });
    }
    if (!product) continue;

    const currentStock = Number(product.stock ?? 0);
    const nextStock = currentStock - qty;
    const unitCost = Number(product.buyingPrice ?? 0);

    product.stock = nextStock;
    await product.save();

    const variant = [item.color, item.size].filter(Boolean).join(" / ");

    await StockLedger.create({
      productId: product._id,
      productName: product.name,
      sku: product.sku || "",
      variant,
      type: "ORDER_DELIVERED",
      quantityChange: -qty,
      balanceAfter: nextStock,
      unitCost,
      totalCost: Number((qty * unitCost).toFixed(2)),
      reference: refCode,
      note: `Delivered (${qty} pcs)`,
    });
  }

  order.stockDeducted = true;
  await order.save();

  return { updated: true };
}