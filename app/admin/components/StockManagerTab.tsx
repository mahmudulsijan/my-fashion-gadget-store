"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  Plus,
  History,
  Search,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Calculator,
} from "lucide-react";

type StockItem = {
  _id: string;
  name: string;
  category: string;
  sku: string;
  stock: number;
  buyingPrice: number;
  sellingPrice: number;
  lowStockThreshold: number;
  costValue: number;
  retailValue: number;
  image?: string;
  updatedAt?: string;
};

type StockSummary = {
  totalStockCostValue: number;
  totalPotentialRetailValue: number;
  totalUnitsInStock: number;
  lowStockItems: number;
  outOfStockItems: number;
  totalProducts: number;
};

type LedgerEntry = {
  _id: string;
  productId: string;
  productName: string;
  sku?: string;
  variant?: string;
  type:
    | "PURCHASE_IN"
    | "ORDER_DELIVERED"
    | "RETURN_IN"
    | "DAMAGE_OUT"
    | "ADJUSTMENT";
  quantityChange: number;
  balanceAfter: number;
  unitCost: number;
  totalCost: number;
  reference?: string;
  note?: string;
  createdAt: string;
};

function formatBDT(amount: number): string {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return `৳${safe.toLocaleString("en-BD", {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function getTypeLabel(type: LedgerEntry["type"]): string {
  switch (type) {
    case "PURCHASE_IN":
      return "Stock Purchase In";
    case "ORDER_DELIVERED":
      return "Order Delivered Out";
    case "RETURN_IN":
      return "Return In";
    case "DAMAGE_OUT":
      return "Damage / Loss Out";
    case "ADJUSTMENT":
      return "Manual Adjustment";
    default:
      return type;
  }
}

export default function StockManagerTab() {
  const [items, setItems] = useState<StockItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState<StockSummary>({
    totalStockCostValue: 0,
    totalPotentialRetailValue: 0,
    totalUnitsInStock: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
    totalProducts: 0,
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");

  // Stock Entry Form State
  const [isEntryOpen, setIsEntryOpen] = useState<boolean>(false);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [entryType, setEntryType] = useState<
    "PURCHASE_IN" | "DAMAGE_OUT" | "RETURN_IN" | "ADJUSTMENT"
  >("PURCHASE_IN");
  const [quantity, setQuantity] = useState<string>("");
  const [unitCost, setUnitCost] = useState<string>("");
  const [variant, setVariant] = useState<string>("");
  const [reference, setReference] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formFeedback, setFormFeedback] = useState<string>("");

  // Product Ledger History Drawer/Modal
  const [historyProduct, setHistoryProduct] = useState<StockItem | null>(null);
  const [productLogs, setProductLogs] = useState<LedgerEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const loadStockData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/stock?t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load inventory");
      }
      const loadedItems: StockItem[] = Array.isArray(data.items)
        ? data.items.map((item: Partial<StockItem>) => ({
            _id: String(item._id || ""),
            name: String(item.name || ""),
            category: String(item.category || ""),
            sku: String(item.sku || ""),
            stock: Math.max(0, Number(item.stock ?? 0)),
            buyingPrice: Math.max(0, Number(item.buyingPrice ?? 0)),
            sellingPrice: Math.max(0, Number(item.sellingPrice ?? 0)),
            lowStockThreshold: Math.max(0, Number(item.lowStockThreshold ?? 5)),
            costValue: Number(item.costValue ?? 0),
            retailValue: Number(item.retailValue ?? 0),
            image: item.image,
            updatedAt: item.updatedAt,
          }))
        : [];

      setItems(loadedItems);
      setRecentLogs(Array.isArray(data.recentLogs) ? data.recentLogs : []);
      if (data.summary) {
        setSummary(data.summary);
      }

      setSelectedProductId((prevId) => {
        if (prevId && loadedItems.some((i) => i._id === prevId)) {
          return prevId;
        }
        return loadedItems[0]?._id || "";
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error loading stock");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStockData();
  }, [loadStockData]);

  const openEntryModalForProduct = (prod?: StockItem) => {
    setFormFeedback("");
    const target =
      prod || items.find((i) => i._id === selectedProductId) || items[0];
    if (target) {
      setSelectedProductId(target._id);
      setUnitCost(target.buyingPrice > 0 ? String(target.buyingPrice) : "");
    }
    setEntryType("PURCHASE_IN");
    setQuantity("");
    setVariant("");
    setReference("");
    setNote("");
    setIsEntryOpen(true);
  };

  const handleProductChange = (newId: string) => {
    setSelectedProductId(newId);
    const found = items.find((i) => i._id === newId);
    if (found) {
      setUnitCost(found.buyingPrice > 0 ? String(found.buyingPrice) : "");
    }
  };

  const selectedProduct = useMemo(
    () => items.find((i) => i._id === selectedProductId) || null,
    [items, selectedProductId]
  );

  const liveCalculation = useMemo(() => {
    const currentStock = Math.max(0, Number(selectedProduct?.stock ?? 0));
    const currentBuy = Math.max(0, Number(selectedProduct?.buyingPrice ?? 0));
    const qtyNum = Math.max(0, Number(quantity || 0));
    const costNum = Math.max(0, Number(unitCost || 0));

    let nextStock = currentStock;
    let nextAvgBuy = currentBuy;

    if (entryType === "PURCHASE_IN") {
      nextStock = currentStock + qtyNum;
      if (qtyNum > 0 && costNum > 0 && nextStock > 0) {
        const prevBuyEffective = currentBuy > 0 ? currentBuy : costNum;
        nextAvgBuy = Number(
          (
            (currentStock * prevBuyEffective + qtyNum * costNum) /
            nextStock
          ).toFixed(2)
        );
      }
    } else if (entryType === "RETURN_IN") {
      nextStock = currentStock + qtyNum;
    } else if (entryType === "DAMAGE_OUT") {
      nextStock = Math.max(0, currentStock - qtyNum);
    } else if (entryType === "ADJUSTMENT") {
      nextStock = qtyNum;
      if (costNum > 0) {
        nextAvgBuy = Number(costNum.toFixed(2));
      }
    }

    const nextStockValue = Number((nextStock * nextAvgBuy).toFixed(2));
    const entryTotalCost = Number(
      (
        (entryType === "PURCHASE_IN"
          ? qtyNum
          : Math.abs(nextStock - currentStock)) *
        (entryType === "PURCHASE_IN" && costNum > 0 ? costNum : nextAvgBuy)
      ).toFixed(2)
    );

    return {
      currentStock,
      currentBuy,
      nextStock,
      nextAvgBuy,
      nextStockValue,
      entryTotalCost,
    };
  }, [selectedProduct, quantity, unitCost, entryType]);

  const openProductHistory = useCallback(async (prod: StockItem) => {
    setHistoryProduct(prod);
    setLoadingHistory(true);
    try {
      const res = await fetch(
        `/api/admin/stock?productId=${encodeURIComponent(prod._id)}&t=${Date.now()}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setProductLogs(Array.isArray(data.logs) ? data.logs : []);
      } else {
        setProductLogs([]);
      }
    } catch {
      setProductLogs([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const handleStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormFeedback("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          type: entryType,
          quantity: Number(quantity),
          unitCost: Number(unitCost || 0),
          variant,
          reference,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to update stock");
      }

      setIsEntryOpen(false);
      setQuantity("");
      setReference("");
      setNote("");
      await loadStockData();
      if (historyProduct && historyProduct._id === selectedProductId) {
        await openProductHistory(historyProduct);
      }
    } catch (err: unknown) {
      setFormFeedback(
        err instanceof Error ? err.message : "Could not save stock entry"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const computedSummary = useMemo(() => {
    if (items.length === 0) return summary;
    const totalStockCostValue = Number(
      items
        .reduce(
          (sum, i) => sum + Math.max(0, i.stock) * Math.max(0, i.buyingPrice),
          0
        )
        .toFixed(2)
    );
    const totalPotentialRetailValue = Number(
      items
        .reduce(
          (sum, i) => sum + Math.max(0, i.stock) * Math.max(0, i.sellingPrice),
          0
        )
        .toFixed(2)
    );
    const totalUnitsInStock = items.reduce(
      (sum, i) => sum + Math.max(0, i.stock),
      0
    );
    const lowStockItems = items.filter(
      (i) => i.stock > 0 && i.stock <= i.lowStockThreshold
    ).length;
    const outOfStockItems = items.filter((i) => i.stock <= 0).length;

    return {
      totalStockCostValue,
      totalPotentialRetailValue,
      totalUnitsInStock,
      lowStockItems,
      outOfStockItems,
      totalProducts: items.length,
    };
  }, [items, summary]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (stockFilter === "out" && item.stock > 0) return false;
      if (
        stockFilter === "low" &&
        (item.stock <= 0 || item.stock > item.lowStockThreshold)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, stockFilter]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Inventory & Stock Ledger
          </h2>
          <p className="text-sm text-slate-600">
            Stock Value (Cost) = In Stock × Avg. Buy Price • Total Stock Value = সব প্রোডাক্টের Cost Value-এর যোগফল।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadStockData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openEntryModalForProduct()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Stock Entry / Adjust
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Total Stock Value (Buying Cost)
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatBDT(computedSummary.totalStockCostValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            সব প্রোডাক্টের (Stock × Avg. Buy Price) যোগফল
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Potential Retail Value
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatBDT(computedSummary.totalPotentialRetailValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            সব স্টক বিক্রি করলে সম্ভাব্য মোট বিক্রয়মূল্য
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Total Units in Stock
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {computedSummary.totalUnitsInStock} pcs
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {computedSummary.totalProducts} products
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Low / Out of Stock
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {computedSummary.lowStockItems} Low{" "}
            <span className="text-sm font-semibold text-rose-600">
              • {computedSummary.outOfStockItems} Out
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Needs restock attention
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStockFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              stockFilter === "all"
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setStockFilter("low")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              stockFilter === "low"
                ? "bg-amber-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Low Stock ({computedSummary.lowStockItems})
          </button>
          <button
            type="button"
            onClick={() => setStockFilter("out")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              stockFilter === "out"
                ? "bg-rose-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Out of Stock ({computedSummary.outOfStockItems})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product name, SKU, category..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-slate-600"
          />
        </div>
      </div>

      {/* Main Inventory Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">SKU</th>
              <th className="px-4 py-3 font-semibold">In Stock</th>
              <th className="px-4 py-3 font-semibold">
                <div>Avg. Buy Price</div>
                <div className="text-[10px] font-normal text-slate-400">
                  প্রতি পিস গড় কেনা
                </div>
              </th>
              <th className="px-4 py-3 font-semibold">Selling Price</th>
              <th className="px-4 py-3 font-semibold">
                <div>Stock Value (Cost)</div>
                <div className="text-[10px] font-normal text-slate-400">
                  Stock × Avg. Buy Price
                </div>
              </th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading inventory...
                </td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No products found matching your filter.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isOut = item.stock <= 0;
                const isLow = !isOut && item.stock <= item.lowStockThreshold;
                const rowCostValue = Number(
                  (Math.max(0, item.stock) * Math.max(0, item.buyingPrice)).toFixed(
                    2
                  )
                );
                return (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-9 w-9 rounded-md border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-100">
                            <Package className="h-4 w-4 text-slate-500" />
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-slate-900">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.category}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                      {item.sku || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
                          isOut
                            ? "bg-rose-100 text-rose-700"
                            : isLow
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {item.stock} pcs
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {formatBDT(item.buyingPrice)}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {formatBDT(item.sellingPrice)}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatBDT(rowCostValue)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEntryModalForProduct(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          Stock In
                        </button>
                        <button
                          type="button"
                          onClick={() => openProductHistory(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <History className="h-3 w-3" />
                          Ledger
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Recent Stock Movements Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-bold text-slate-900">
          Recent Stock Ledger Movements
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Date</th>
                <th className="py-2 px-3 font-semibold">Product</th>
                <th className="py-2 px-3 font-semibold">Type</th>
                <th className="py-2 px-3 font-semibold">Change</th>
                <th className="py-2 px-3 font-semibold">Balance</th>
                <th className="py-2 px-3 font-semibold">Unit Cost</th>
                <th className="py-2 pl-3 font-semibold">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {recentLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-5 text-center text-slate-500">
                    No stock movement records yet.
                  </td>
                </tr>
              ) : (
                recentLogs.slice(0, 15).map((log) => {
                  const isPositive = log.quantityChange > 0;
                  return (
                    <tr key={log._id}>
                      <td className="py-2 pr-3 text-[11px] text-slate-500">
                        {new Date(log.createdAt).toLocaleString("en-BD", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {log.productName}
                        {log.variant ? (
                          <span className="ml-1.5 text-[11px] text-slate-500">
                            ({log.variant})
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2 px-3">{getTypeLabel(log.type)}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center gap-0.5 font-semibold ${
                            isPositive ? "text-emerald-700" : "text-rose-700"
                          }`}
                        >
                          {isPositive ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {isPositive
                            ? `+${log.quantityChange}`
                            : log.quantityChange}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-semibold">
                        {log.balanceAfter} pcs
                      </td>
                      <td className="py-2 px-3">{formatBDT(log.unitCost)}</td>
                      <td className="py-2 pl-3 text-[11px] text-slate-500">
                        {log.reference || log.note || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Entry / Adjustment Modal */}
      {isEntryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Stock Entry / Adjustment
              </h3>
              <button
                type="button"
                onClick={() => setIsEntryOpen(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleStockSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Product
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                  required
                >
                  {items.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (Stock: {p.stock} pcs • Avg. Buy:{" "}
                      {formatBDT(p.buyingPrice)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Entry Type
                  </label>
                  <select
                    value={entryType}
                    onChange={(e) =>
                      setEntryType(
                        e.target.value as
                          | "PURCHASE_IN"
                          | "DAMAGE_OUT"
                          | "RETURN_IN"
                          | "ADJUSTMENT"
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                  >
                    <option value="PURCHASE_IN">Purchase In (+)</option>
                    <option value="RETURN_IN">Return In (+)</option>
                    <option value="DAMAGE_OUT">Damage / Loss (-)</option>
                    <option value="ADJUSTMENT">Set Exact Stock (=)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    {entryType === "ADJUSTMENT"
                      ? "New Stock Qty"
                      : "Quantity (pcs)"}
                  </label>
                  <input
                    type="number"
                    min={entryType === "ADJUSTMENT" ? 0 : 1}
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 20"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                    required
                  />
                </div>
              </div>

              {(entryType === "PURCHASE_IN" || entryType === "ADJUSTMENT") && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    {entryType === "PURCHASE_IN"
                      ? "Unit Buying Price (৳) — প্রতি পিস কেনা দাম"
                      : "Set Avg. Buy Price (৳) — Optional"}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    placeholder="e.g. 1200"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                    required={entryType === "PURCHASE_IN"}
                  />
                </div>
              )}

              {/* Easy Live Calculation Box */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Calculator className="h-3.5 w-3.5 text-slate-600" />
                  <span>হিসাবের সারসংক্ষেপ (Live Preview)</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>বর্তমান স্টক ও গড় কেনা দাম:</span>
                  <span className="font-semibold text-slate-800">
                    {liveCalculation.currentStock} pcs ×{" "}
                    {formatBDT(liveCalculation.currentBuy)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>এই এন্ট্রির খরচ / পরিমাণ:</span>
                  <span className="font-semibold text-slate-800">
                    {formatBDT(liveCalculation.entryTotalCost)}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    আপডেটের পর Avg. Buy Price:
                  </span>
                  <span className="font-bold text-emerald-700">
                    {formatBDT(liveCalculation.nextAvgBuy)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    আপডেটের পর Stock Value (Cost):
                  </span>
                  <span className="font-bold text-slate-900">
                    {liveCalculation.nextStock} pcs ×{" "}
                    {formatBDT(liveCalculation.nextAvgBuy)} ={" "}
                    {formatBDT(liveCalculation.nextStockValue)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Variant (Optional)
                  </label>
                  <input
                    type="text"
                    value={variant}
                    onChange={(e) => setVariant(e.target.value)}
                    placeholder="e.g. Black / 40"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Reference / Batch
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. LOT-12"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Supplier or remark"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-600"
                />
              </div>

              {formFeedback && (
                <p className="rounded-md bg-rose-50 px-3 py-2 text-rose-700">
                  {formFeedback}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEntryOpen(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Save Stock Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Product Ledger Modal */}
      {historyProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {historyProduct.name} — Stock Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Current Stock: <strong>{historyProduct.stock} pcs</strong> •
                  Avg. Buy:{" "}
                  <strong>{formatBDT(historyProduct.buyingPrice)}</strong> •
                  Stock Value:{" "}
                  <strong>
                    {formatBDT(
                      historyProduct.stock * historyProduct.buyingPrice
                    )}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryProduct(null)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Date</th>
                    <th className="py-2 px-3 font-semibold">Movement</th>
                    <th className="py-2 px-3 font-semibold">Qty</th>
                    <th className="py-2 px-3 font-semibold">Balance</th>
                    <th className="py-2 px-3 font-semibold">Unit Cost</th>
                    <th className="py-2 pl-3 font-semibold">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {loadingHistory ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        Loading history...
                      </td>
                    </tr>
                  ) : productLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        No ledger entries found for this product.
                      </td>
                    </tr>
                  ) : (
                    productLogs.map((log) => {
                      const pos = log.quantityChange > 0;
                      return (
                        <tr key={log._id}>
                          <td className="py-2 pr-3 text-[11px] text-slate-500">
                            {new Date(log.createdAt).toLocaleString("en-BD", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </td>
                          <td className="py-2 px-3">{getTypeLabel(log.type)}</td>
                          <td
                            className={`py-2 px-3 font-semibold ${
                              pos ? "text-emerald-700" : "text-rose-700"
                            }`}
                          >
                            {pos ? `+${log.quantityChange}` : log.quantityChange}
                          </td>
                          <td className="py-2 px-3 font-semibold">
                            {log.balanceAfter} pcs
                          </td>
                          <td className="py-2 px-3">
                            {formatBDT(log.unitCost)}
                          </td>
                          <td className="py-2 pl-3 text-[11px] text-slate-500">
                            {log.reference || log.note || "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}