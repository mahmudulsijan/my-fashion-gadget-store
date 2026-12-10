import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/app/lib/mongodb";
import Product from "@/app/models/Product";
import StockLedger from "@/app/models/StockLedger";
import { hasAdminAccess } from "@/app/lib/adminAuth";

function roundMoney(val: number): number {
  return Number((Number.isFinite(val) ? val : 0).toFixed(2));
}

export async function GET(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (productId) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json(
          { success: false, message: "Invalid product ID" },
          { status: 400 }
        );
      }
      const logs = await StockLedger.find({ productId })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      return NextResponse.json(
        { success: true, logs },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const products = await Product.find({}).sort({ name: 1 }).lean();

    let totalStockCostValue = 0;
    let totalPotentialRetailValue = 0;
    let totalUnitsInStock = 0;
    let lowStockItems = 0;
    let outOfStockItems = 0;

    const items = products.map((p: any) => {
      const stock = Math.max(0, Number(p.stock ?? 0));
      const buyPrice = Math.max(0, Number(p.buyingPrice ?? 0));
      const sellPrice = Math.max(0, Number(p.price ?? 0));
      const threshold = Math.max(0, Number(p.lowStockThreshold ?? 5));

      const costValue = roundMoney(stock * buyPrice);
      const retailValue = roundMoney(stock * sellPrice);

      totalStockCostValue = roundMoney(totalStockCostValue + costValue);
      totalPotentialRetailValue = roundMoney(
        totalPotentialRetailValue + retailValue
      );
      totalUnitsInStock += stock;

      if (stock <= 0) {
        outOfStockItems += 1;
      } else if (stock <= threshold) {
        lowStockItems += 1;
      }

      return {
        _id: String(p._id),
        name: p.name,
        category: p.category,
        sku: p.sku || "",
        stock,
        buyingPrice: buyPrice,
        sellingPrice: sellPrice,
        lowStockThreshold: threshold,
        costValue,
        retailValue,
        image: p.image || "",
        updatedAt: p.updatedAt,
      };
    });

    const recentLogs = await StockLedger.find({})
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();

    return NextResponse.json(
      {
        success: true,
        summary: {
          totalStockCostValue,
          totalPotentialRetailValue,
          totalUnitsInStock,
          lowStockItems,
          outOfStockItems,
          totalProducts: items.length,
        },
        items,
        recentLogs,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to load stock";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!hasAdminAccess(req, ["admin", "staff"])) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectDB();
    const body = await req.json();

    const productId = String(body.productId || "").trim();
    const quantity = Number(body.quantity);
    const rawCost = body.unitCost ?? body.buyingPrice ?? 0;
    const unitCost = Number(rawCost);
    const type = String(body.type || "PURCHASE_IN").trim();
    const variant = body.variant ? String(body.variant).trim() : "";
    const reference = body.reference ? String(body.reference).trim() : "";
    const note = body.note ? String(body.note).trim() : "";

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json(
        { success: false, message: "Valid product selection is required" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(quantity) ||
      (type === "ADJUSTMENT" ? quantity < 0 : quantity <= 0)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            type === "ADJUSTMENT"
              ? "New stock quantity cannot be negative"
              : "Quantity must be greater than 0",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(unitCost) || unitCost < 0) {
      return NextResponse.json(
        { success: false, message: "Buying price cannot be negative" },
        { status: 400 }
      );
    }

    const product: any = await Product.findById(productId);
    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    const currentStock = Math.max(0, Number(product.stock ?? 0));
    const currentBuyPrice = Math.max(0, Number(product.buyingPrice ?? 0));

    let delta = 0;
    let nextStock = currentStock;
    let nextBuyPrice = currentBuyPrice;
    let effectiveUnitCost = unitCost;

    if (type === "PURCHASE_IN") {
      delta = quantity;
      nextStock = currentStock + quantity;

      if (nextStock > 0) {
        const basePrevBuyPrice =
          currentBuyPrice > 0 ? currentBuyPrice : unitCost;
        const prevValue = currentStock * basePrevBuyPrice;
        const newValue = quantity * unitCost;
        nextBuyPrice =
          unitCost > 0
            ? roundMoney((prevValue + newValue) / nextStock)
            : currentBuyPrice;
      }
      effectiveUnitCost = unitCost > 0 ? unitCost : currentBuyPrice;
    } else if (type === "RETURN_IN") {
      delta = quantity;
      nextStock = currentStock + quantity;
      effectiveUnitCost = currentBuyPrice;
    } else if (type === "DAMAGE_OUT") {
      delta = -quantity;
      nextStock = Math.max(0, currentStock - quantity);
      effectiveUnitCost = currentBuyPrice;
    } else if (type === "ADJUSTMENT") {
      delta = quantity - currentStock;
      nextStock = quantity;
      if (unitCost > 0) {
        nextBuyPrice = roundMoney(unitCost);
      }
      effectiveUnitCost = nextBuyPrice;
    } else {
      return NextResponse.json(
        { success: false, message: "Invalid stock operation type" },
        { status: 400 }
      );
    }

    product.stock = nextStock;
    product.buyingPrice = nextBuyPrice;
    await product.save();

    const ledger = await StockLedger.create({
      productId: product._id,
      productName: product.name,
      sku: product.sku || "",
      variant,
      type,
      quantityChange: delta,
      balanceAfter: nextStock,
      unitCost: effectiveUnitCost,
      totalCost: roundMoney(Math.abs(delta) * effectiveUnitCost),
      reference,
      note,
    });

    revalidatePath("/");
    revalidatePath("/api/products");
    revalidatePath("/api/admin/stock");

    return NextResponse.json({
      success: true,
      product,
      ledger,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to update stock";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}