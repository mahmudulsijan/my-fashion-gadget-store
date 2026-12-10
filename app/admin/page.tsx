"use client";

import StaffSubscribersSection from "@/app/components/StaffSubscribersSection";
import StockManagerTab from "@/app/admin/components/StockManagerTab";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Package,
  ShoppingBag,
  LogOut,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  Search,
  ExternalLink,
  Upload,
  X,
  Pencil,
  Eye,
  EyeOff,
  LayoutDashboard,
  Users,
  UserCheck,
  BarChart3,
  Settings,
  Menu,
  TrendingUp,
  CreditCard,
  ShieldCheck,
  Mail,
  Star,
  Palette,
  Images,
  Link2,
  Sun,
  Moon,
  Printer,
  Truck,
  Clock,
  Activity,
  Send,
  UserCog,
  CheckCircle2,
  AlertCircle,
  Tag,
  Radio,
  Sparkles,
  KeyRound,
  Bell,
} from "lucide-react";

interface ProductItem {
  _id: string;
  name: string;
  category: string;
  subCategory?: string;
  price: number;
  oldPrice?: number;
  buyingPrice?: number;
  image: string;
  images?: string[];
  colorImages?: Record<string, string>;
  badge?: string;
  sizes?: string[];
  colors?: string[];
  variantStock?: Record<string, number>;
  flashSale?: {
    enabled?: boolean;
    discountPercent?: number;
    startsAt?: string;
    endsAt?: string;
  };
  specs?: string;
  description?: string;
  stock?: number;
}

interface OrderProductLine {
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
  image?: string;
}

interface OrderItem {
  _id: string;
  customerName: string;
  phone: string;
  address: string;
  items: OrderProductLine[];
  totalAmount: number;
  status: string;
  paymentVerified?: boolean;
  courierName?: string;
  courierTrackingCode?: string;
  checkoutAt?: string;
  createdAt?: string;
}

interface SubscriberItem {
  _id: string;
  email: string;
  createdAt?: string;
}

interface CustomerReviewItem {
  id: string;
  productId?: string;
  name: string;
  rating: number;
  comment: string;
  photo?: string;
  status?: "pending" | "approved" | "rejected";
  createdAt?: string;
}

interface LoggedInUserRecord {
  id: string;
  name: string;
  email: string;
  provider: string;
  district?: string;
  address?: string;
  verified?: boolean;
  lastActiveAt?: string;
  isLocalOnly?: boolean;
}

interface CustomerProfileSummary {
  phone: string;
  name: string;
  address: string;
  orderCount: number;
  totalSpent: number;
  orders: OrderItem[];
}

interface CouponItem {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount?: number;
  expiresAt?: string;
  active: boolean;
  description?: string;
}

interface DeliverySettings {
  insideMymensinghCharge: number;
  outsideMymensinghCharge: number;
  freeDeliveryThreshold: number;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
  flashSaleDiscountPercent: number;
  flashSaleEndsAt: string;
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  warehouseAddress: string;
  minOrderAmount: number;
  codEnabled: boolean;
  maintenanceMode: boolean;
  defaultCourier: string;
  slipFooterNote: string;
  heroAnnouncement?: string;
  storefrontThemePreset?: "maveron-obsidian" | "maveron-ivory";
  syncVersion?: number;
  lastSyncedAt?: string;
}

interface ActivityLogItem {
  id: string;
  type: "Login" | "Checkout" | "Order" | "Review" | "Audit" | "Courier" | "Mail";
  actor: string;
  role?: "admin" | "staff" | "customer";
  detail: string;
  timestamp: string;
}

type StaffPermissionKey =
  | "overview"
  | "stock"
  | "sales"
  | "orders"
  | "courier"
  | "products"
  | "coupons"
  | "customers"
  | "users"
  | "subscribers"
  | "reviews"
  | "staffs"
  | "activity"
  | "settings";

interface StaffAccountItem {
  id: string;
  name: string;
  email: string;
  password?: string;
  roleTitle: string;
  active: boolean;
  hasPassword?: boolean;
  passwordUpdatedAt?: string;
  lastActiveAt?: string;
  permissions: Partial<Record<StaffPermissionKey, boolean>>;
}

type AdminSection =
  | "overview"
  | "stock"
  | "sales"
  | "orders"
  | "courier"
  | "products"
  | "coupons"
  | "customers"
  | "users"
  | "subscribers"
  | "reviews"
  | "staffs"
  | "activity"
  | "settings";

type SalesPeriodTab = "daily" | "monthly" | "yearly";
type ThemeMode = "night" | "day";
type AdminRole = "admin" | "staff";

const VALID_SECTIONS: AdminSection[] = [
  "overview",
  "stock",
  "sales",
  "orders",
  "courier",
  "products",
  "coupons",
  "customers",
  "users",
  "subscribers",
  "reviews",
  "staffs",
  "activity",
  "settings",
];

const BRAND_NAME = "MAVÉRON";
const BRAND_TAGLINE = "Everyday Fashion & Tech";
const SUPPORT_EMAIL = "maveron.store@gmail.com";
const LOGO_SRC = "/images/maveron-logo.png";
const REGISTERED_ACCOUNTS_KEY = "maveron_registered_accounts";
const CUSTOMER_PROFILE_KEY = "maveron_user";
const THEME_STORAGE_KEY = "fg_admin_theme_mode";
const SECTION_STORAGE_KEY = "fg_admin_active_section";
const ACTIVITY_STORAGE_KEY = "fg_admin_activity_timeline";
const STAFFS_STORAGE_KEY = "fg_admin_staff_accounts";
const STAFFS_BROADCAST_CHANNEL = "maveron_staffs_sync_channel";
const ACTIVE_SESSION_PROFILE_KEY = "fg_admin_session_profile";
const COUPONS_STORAGE_KEY = "maveron_storefront_coupons";
const STOREFRONT_SYNC_KEY = "maveron_storefront_sync_payload";
const STOREFRONT_BROADCAST_CHANNEL = "maveron_storefront_sync_channel";

const STORE_SUBCATEGORIES = [
  "Men's Fashion",
  "Women's Fashion",
  "Men's Footwear",
  "Women's Footwear",
  "Gadgets",
  "Beauty Products",
  "Mobile Accessories",
] as const;

const QUICK_COLOR_PRESETS = [
  "Black",
  "White",
  "Midnight Blue",
  "Silver",
  "Gold",
] as const;

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Returned",
  "Cancelled",
] as const;

const COURIER_PARTNERS = [
  "Steadfast Courier",
  "Pathao Courier",
  "RedX Logistics",
  "Sundarban Courier",
  "Paperfly",
  "SA Paribahan",
] as const;

const EMPTY_STAFF_PERMISSIONS: Record<StaffPermissionKey, boolean> = {
  overview: false,
  stock:false,
  sales: false,
  orders: false,
  courier: false,
  products: false,
  coupons: false,
  customers: false,
  users: false,
  subscribers: false,
  reviews: false,
  staffs: false,
  activity: false,
  settings: false,
};

const STAFF_PERMISSION_LABELS: { key: StaffPermissionKey; label: string }[] = [
  { key: "overview", label: "Dashboard" },
  { key: "stock", label: "Stock & Ledger" },
  { key: "sales", label: "Sales" },
  { key: "orders", label: "Orders & TrxID" },
  { key: "courier", label: "Courier Control" },
  { key: "products", label: "Products & Stock" },
  { key: "coupons", label: "Coupons" },
  { key: "customers", label: "Customers" },
  { key: "users", label: "Users Activity" },
  { key: "subscribers", label: "Subscribers Mail" },
  { key: "reviews", label: "Reviews" },
  { key: "staffs", label: "Staffs Activity" },
  { key: "activity", label: "Timeline" },
  { key: "settings", label: "Settings" },
];

const DEFAULT_STAFFS: StaffAccountItem[] = [
  {
    id: "staff-default-1",
    name: "Order & Dispatch Staff",
    email: "dispatch.maveron@gmail.com",
    roleTitle: "Order & Courier Executive",
    active: true,
    hasPassword: true,
    lastActiveAt: new Date().toISOString(),
    permissions: { ...EMPTY_STAFF_PERMISSIONS },
  },
];

const DEFAULT_COUPONS: CouponItem[] = [];


const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  insideMymensinghCharge: 70,
  outsideMymensinghCharge: 130,
  freeDeliveryThreshold: 0,
  bkashNumber: "01782141520",
  nagadNumber: "01782141520",
  rocketNumber: "015339196489",
  flashSaleDiscountPercent: 15,
  flashSaleEndsAt: "",
  storeName: "MAVÉRON",
  supportEmail: "maveron.store@gmail.com",
  supportPhone: "01782141520",
  warehouseAddress: "Mymensingh Sadar, Mymensingh, Bangladesh",
  minOrderAmount: 0,
  codEnabled: true,
  maintenanceMode: false,
  defaultCourier: "Steadfast Courier",
  slipFooterNote:
    "Thank you for shopping with MAVÉRON! Please check your parcel in front of the delivery rider.",
  heroAnnouncement: "",
  storefrontThemePreset: "maveron-obsidian",
  syncVersion: 1,
  lastSyncedAt: "",
};

function isValidSection(val: string | null | undefined): val is AdminSection {
  if (!val) return false;
  return (VALID_SECTIONS as string[]).includes(val);
}

function readPersistedSectionFromBrowser(): AdminSection {
  if (typeof window === "undefined") return "overview";
  try {
    const hashVal = window.location.hash.replace(/^#/, "").trim();
    if (isValidSection(hashVal)) return hashVal;

    const params = new URLSearchParams(window.location.search);
    const tabVal = params.get("tab");
    if (isValidSection(tabVal)) return tabVal;

    const savedLocal = localStorage.getItem(SECTION_STORAGE_KEY);
    if (isValidSection(savedLocal)) return savedLocal;

    const savedSession = sessionStorage.getItem(SECTION_STORAGE_KEY);
    if (isValidSection(savedSession)) return savedSession;
  } catch {
    // ignore storage errors
  }
  return "overview";
}

function persistSection(sec: AdminSection) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SECTION_STORAGE_KEY, sec);
    sessionStorage.setItem(SECTION_STORAGE_KEY, sec);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", sec);
    url.hash = sec;
    window.history.replaceState(null, "", url.toString());
  } catch {
    // ignore history/storage errors
  }
}

function readThemeFromBrowser(): ThemeMode {
  if (typeof window === "undefined") return "night";
  try {
    const attr = document.documentElement.getAttribute("data-admin-theme");
    if (attr === "day" || attr === "night") return attr;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "day" || saved === "night") return saved;
  } catch {
    // ignore storage errors
  }
  return "night";
}

function applyThemeImmediate(mode: ThemeMode) {
  if (typeof window === "undefined") return;
  const bg = mode === "day" ? "#F4F5F7" : "#0B0C0E";
  const fg = mode === "day" ? "#1E293B" : "#E4E4E7";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    document.documentElement.setAttribute("data-admin-theme", mode);
    document.documentElement.style.backgroundColor = bg;
    document.documentElement.style.color = fg;
    if (document.body) {
      document.body.style.backgroundColor = bg;
      document.body.style.color = fg;
    }
  } catch {
    // ignore
  }
}

async function safeParseJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return { success: false, message: text };
  }
}

async function safeFetchJson(url: string): Promise<{
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
}> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      credentials: "include",
    });
    const data = await safeParseJson(res);
    return {
      ok: res.ok,
      status: res.status,
      data,
    };
  } catch (err) {
    console.warn(`Network fetch warning for ${url}:`, err);
    return {
      ok: false,
      status: 0,
      data: {},
    };
  }
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  const limit = Math.max(1, Math.min(concurrency, items.length));
  let idx = 0;
  const runners = Array.from({ length: limit }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

function normalizeReviewRecord(
  raw: Record<string, unknown>,
  idx: number,
  sourceKey?: string
): CustomerReviewItem | null {
  const name = String(
    raw?.name ?? raw?.userName ?? raw?.customerName ?? raw?.author ?? ""
  ).trim();
  const comment = String(
    raw?.comment ?? raw?.review ?? raw?.text ?? raw?.message ?? raw?.body ?? ""
  ).trim();

  if (!name && !comment) return null;

  const ratingNum = Number(raw?.rating ?? raw?.stars ?? 5);
  const photoVal = raw?.photo ?? raw?.image ?? raw?.photoUrl ?? raw?.img;
  const statusVal = String(raw?.status || "pending").toLowerCase();
  const normStatus: "pending" | "approved" | "rejected" =
    statusVal === "approved" || statusVal === "rejected"
      ? statusVal
      : "pending";

  return {
    id: String(
      raw?.id ??
        raw?._id ??
        `${sourceKey || "rev"}-${idx}-${name || "user"}`
    ),
    productId: raw?.productId ? String(raw.productId) : undefined,
    name: name || "Customer",
    rating: Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum : 5,
    comment,
    photo:
      typeof photoVal === "string" && photoVal.trim()
        ? photoVal.trim()
        : undefined,
    status: normStatus,
    createdAt: raw?.createdAt ? String(raw.createdAt) : undefined,
  };
}

function extractArrayFromReviewPayload(
  parsed: unknown
): Record<string, unknown>[] {
  if (Array.isArray(parsed)) {
    return parsed.filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object")
    );
  }
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    for (const key of ["reviews", "data", "items", "list"]) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object")
        );
      }
    }
  }
  return [];
}

function doesRawReviewMatchTarget(
  rawItem: Record<string, unknown>,
  idx: number,
  storageKey: string,
  target: CustomerReviewItem
): boolean {
  const rawId =
    rawItem?.id !== undefined && rawItem?.id !== null
      ? String(rawItem.id)
      : rawItem?._id !== undefined && rawItem?._id !== null
      ? String(rawItem._id)
      : null;

  if (rawId && rawId === target.id) return true;

  const fallbackId = `${storageKey}-${idx}-${
    String(
      rawItem?.name ??
        rawItem?.userName ??
        rawItem?.customerName ??
        rawItem?.author ??
        "user"
    ).trim() || "user"
  }`;
  if (fallbackId === target.id) return true;

  const rawName = String(
    rawItem?.name ??
      rawItem?.userName ??
      rawItem?.customerName ??
      rawItem?.author ??
      ""
  ).trim();
  const rawComment = String(
    rawItem?.comment ??
      rawItem?.review ??
      rawItem?.text ??
      rawItem?.message ??
      rawItem?.body ??
      ""
  ).trim();
  const rawCreatedAt = rawItem?.createdAt ? String(rawItem.createdAt) : undefined;

  if (
    rawName === target.name &&
    rawComment === target.comment &&
    (target.createdAt ? rawCreatedAt === target.createdAt : true)
  ) {
    return true;
  }

  return false;
}

function persistReviewStatusToLocalStorage(
  target: CustomerReviewItem,
  nextStatus: "pending" | "approved" | "rejected"
) {
  if (typeof window === "undefined") return;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const storageKey = localStorage.key(i);
      if (!storageKey || !storageKey.toLowerCase().includes("review")) {
        continue;
      }
      const rawVal = localStorage.getItem(storageKey);
      if (!rawVal) continue;
      try {
        const parsed = JSON.parse(rawVal);
        if (Array.isArray(parsed)) {
          let changed = false;
          const updatedArr = parsed.map((entry, idx) => {
            if (!entry || typeof entry !== "object") return entry;
            const rec = entry as Record<string, unknown>;
            if (doesRawReviewMatchTarget(rec, idx, storageKey, target)) {
              changed = true;
              return { ...rec, status: nextStatus };
            }
            return entry;
          });
          if (changed) {
            localStorage.setItem(storageKey, JSON.stringify(updatedArr));
          }
        } else if (parsed && typeof parsed === "object") {
          const obj = parsed as Record<string, unknown>;
          for (const key of ["reviews", "data", "items", "list"]) {
            if (Array.isArray(obj[key])) {
              let changed = false;
              const updatedList = (obj[key] as unknown[]).map((entry, idx) => {
                if (!entry || typeof entry !== "object") return entry;
                const rec = entry as Record<string, unknown>;
                if (doesRawReviewMatchTarget(rec, idx, storageKey, target)) {
                  changed = true;
                  return { ...rec, status: nextStatus };
                }
                return entry;
              });
              if (changed) {
                localStorage.setItem(
                  storageKey,
                  JSON.stringify({ ...obj, [key]: updatedList })
                );
              }
            }
          }
        }
      } catch {
        // ignore non-JSON review keys
      }
    }
  } catch (err) {
    console.error("Failed to persist review status to localStorage:", err);
  }
}

function parseOrderDate(raw?: string): Date {
  if (!raw) return new Date(0);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(0) : d;
}

function formatDateTimeBD(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function isSameLocalDay(d: Date, ref: Date): boolean {
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

function isSameLocalMonth(d: Date, ref: Date): boolean {
  return (
    d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth()
  );
}

function isSameLocalYear(d: Date, ref: Date): boolean {
  return d.getFullYear() === ref.getFullYear();
}

function deriveMainCategory(subCat?: string): "fashion" | "gadget" {
  const val = (subCat || "").trim().toLowerCase();
  if (
    val === "gadgets" ||
    val === "mobile accessories" ||
    val.includes("gadget") ||
    val.includes("mobile") ||
    val.includes("tech")
  ) {
    return "gadget";
  }
  return "fashion";
}

function normalizeSubCategoryLabel(raw?: string, fallbackCat?: string): string {
  const val = (raw || "").trim().toLowerCase();
  if (val.includes("women") && (val.includes("foot") || val.includes("shoe")))
    return "Women's Footwear";
  if (val.includes("men") && (val.includes("foot") || val.includes("shoe")))
    return "Men's Footwear";
  if (val.includes("women") && val.includes("fashion")) return "Women's Fashion";
  if (val.includes("men") && val.includes("fashion")) return "Men's Fashion";
  if (val.includes("beauty")) return "Beauty Products";
  if (val.includes("mobile")) return "Mobile Accessories";
  if (val.includes("gadget")) return "Gadgets";

  const matched = STORE_SUBCATEGORIES.find(
    (item) => item.toLowerCase() === val
  );
  if (matched) return matched;

  if ((fallbackCat || "").toLowerCase().includes("gadget")) return "Gadgets";
  return "Men's Fashion";
}

function isFootwearSubCategory(subCat?: string): boolean {
  const val = (subCat || "").toLowerCase();
  return (
    val.includes("shoe") ||
    val.includes("sneaker") ||
    val.includes("boot") ||
    val.includes("loafer") ||
    val.includes("sandal") ||
    val.includes("footwear")
  );
}

function isGarmentOrFootwearWithSizes(subCat?: string): boolean {
  const val = (subCat || "").toLowerCase();
  return !val.includes("beauty");
}

function getDefaultSizesForSubCategory(subCat?: string): string[] {
  return isFootwearSubCategory(subCat)
    ? ["40", "41", "42", "43"]
    : ["M", "L", "XL"];
}

function parseCommaList(rawText: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of rawText.split(",")) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

function appendPresetToText(currentText: string, preset: string): string {
  const list = parseCommaList(currentText);
  const exists = list.some(
    (item) => item.toLowerCase() === preset.toLowerCase()
  );
  if (exists) return list.join(", ");
  return [...list, preset].join(", ");
}

function collectProductImages(prod: {
  image?: string;
  images?: string[];
}): string[] {
  const list: string[] = [];
  if (Array.isArray(prod.images)) {
    for (const img of prod.images) {
      if (typeof img === "string" && img.trim() && !list.includes(img.trim())) {
        list.push(img.trim());
      }
    }
  }
  if (typeof prod.image === "string" && prod.image.trim()) {
    const main = prod.image.trim();
    if (!list.includes(main)) {
      list.unshift(main);
    }
  }
  return list;
}

function buildColorImageMap(
  colors: string[],
  images: string[]
): Record<string, string> {
  const map: Record<string, string> = {};
  if (colors.length === 0 || images.length === 0) return map;
  colors.forEach((col, idx) => {
    const key = col.trim().toLowerCase();
    const mappedImg = images[idx] || images[idx % images.length] || images[0];
    if (key && mappedImg) {
      map[key] = mappedImg;
    }
  });
  return map;
}

function getStatusBadgeStyle(status: string, isDay: boolean) {
  if (isDay) {
    switch (status) {
      case "Delivered":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Shipped":
      case "Packed":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "Confirmed":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Cancelled":
      case "Returned":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  }

  switch (status) {
    case "Delivered":
      return "bg-emerald-950/70 text-emerald-300 border-emerald-800/60";
    case "Shipped":
    case "Packed":
      return "bg-sky-950/70 text-sky-300 border-sky-800/60";
    case "Confirmed":
      return "bg-indigo-950/70 text-indigo-300 border-indigo-800/60";
    case "Cancelled":
    case "Returned":
      return "bg-rose-950/70 text-rose-300 border-rose-800/60";
    default:
      return "bg-amber-950/70 text-amber-300 border-amber-800/60";
  }
}

function extractPaymentInfo(addressText?: string) {
  const raw = addressText || "";
  let method = "Cash on Delivery";
  if (/bkash/i.test(raw)) method = "bKash";
  else if (/nagad/i.test(raw)) method = "Nagad";
  else if (/rocket/i.test(raw)) method = "Rocket";

  const trxMatch = raw.match(
    /(?:trx(?:id)?|transaction(?:\s*id)?)\s*[:#-]?\s*([a-zA-Z0-9,_-]{4,32})/i
  );
  const trxId = trxMatch ? trxMatch[1].replace(/,$/, "") : null;

  const advanceMatch = raw.match(/Advance Paid:\s*৳?([0-9,]+)/i);
  const codDueMatch = raw.match(/COD Due:\s*৳?([0-9,]+)/i);
  const senderMatch = raw.match(/From:\s*([0-9+]{6,15})/i);

  const cleanStreet = raw.split("•")[0]?.trim() || raw;

  return {
    method,
    trxId,
    advancePaid: advanceMatch ? Number(advanceMatch[1].replace(/,/g, "")) : 0,
    codDue: codDueMatch ? Number(codDueMatch[1].replace(/,/g, "")) : null,
    senderNumber: senderMatch ? senderMatch[1] : null,
    cleanStreet,
  };
}

function isWalletMethod(method: string) {
  return method === "bKash" || method === "Nagad" || method === "Rocket";
}

function getCourierTrackingUrl(courierName?: string, code?: string): string {
  const c = (courierName || "").toLowerCase();
  const q = encodeURIComponent((code || "").trim());
  if (!q) return "";
  if (c.includes("steadfast")) return `https://steadfast.com.bd/t/${q}`;
  if (c.includes("pathao"))
    return `https://merchant.pathao.com/tracking?consignment_id=${q}`;
  if (c.includes("redx"))
    return `https://redx.com.bd/track-global-parcel/?trackingId=${q}`;
  return `/track-order?id=${q}`;
}

async function compressImageToDataUrl(
  file: File,
  maxWidth = 900,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("ফাইল পড়তে সমস্যা হয়েছে"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("সঠিক ছবি ফাইল নয়"));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function normalizeCouponRecord(raw: unknown, idx: number): CouponItem | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const code = String(rec.code || "").trim().toUpperCase();
  if (!code) return null;
  const rawType = String(
    rec.type || rec.discountType || "percent"
  ).toLowerCase();
  const type: "percent" | "fixed" =
    rawType === "fixed" ? "fixed" : "percent";
  const value = Math.max(
    1,
    Number(rec.value ?? rec.discountValue) || 10
  );
  const minOrderAmount = Math.max(0, Number(rec.minOrderAmount) || 0);
  const rawMax = rec.maxDiscount ?? rec.maxDiscountAmount;
  const maxDiscount =
    rawMax !== undefined && rawMax !== null && Number(rawMax) > 0
      ? Number(rawMax)
      : undefined;
  const usageLimit =
    rec.usageLimit !== undefined &&
    rec.usageLimit !== null &&
    Number(rec.usageLimit) > 0
      ? Number(rec.usageLimit)
      : undefined;
  const usedCount = Math.max(0, Number(rec.usedCount) || 0);
  const activeFlag =
    rec.active !== undefined
      ? Boolean(rec.active)
      : rec.isActive !== undefined
      ? Boolean(rec.isActive)
      : true;
  return {
    id: String(rec.id || rec._id || `cpn-${idx}-${code}`),
    code,
    type,
    value,
    minOrderAmount,
    maxDiscount,
    usageLimit,
    usedCount,
    expiresAt: rec.expiresAt ? String(rec.expiresAt).slice(0, 10) : undefined,
    active: activeFlag,
    description: rec.description ? String(rec.description) : undefined,
  };
}

export default function AdminPage() {
  const [themeMode, setThemeMode] = useState<ThemeMode>("night");
  const isDay = themeMode === "day";

  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole>("admin");
  const [adminActorName, setAdminActorName] = useState("Store Owner");
  const [adminActorEmail, setAdminActorEmail] = useState("");
  const [loginMode, setLoginMode] = useState<AdminRole>("admin");
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [courierStatusTab, setCourierStatusTab] = useState<string>("All");
  const [selectedCourierIds, setSelectedCourierIds] = useState<string[]>([]);

  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [salesPeriodTab, setSalesPeriodTab] = useState<SalesPeriodTab>("daily");
  const [salesProductSearch, setSalesProductSearch] = useState("");
  const [salesProductSort, setSalesProductSort] = useState<
    "top" | "low" | "revenue"
  >("top");

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [reviews, setReviews] = useState<CustomerReviewItem[]>([]);
  const [loggedInUsers, setLoggedInUsers] = useState<LoggedInUserRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [activityFilter, setActivityFilter] = useState<string>("All");
  const [loadingData, setLoadingData] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingSubscriberId, setDeletingSubscriberId] = useState<
    string | null
  >(null);

  // Coupon Control State
 const [coupons, setCoupons] = useState<CouponItem[]>(DEFAULT_COUPONS);
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [couponTypeInput, setCouponTypeInput] = useState<"percent" | "fixed">(
    "percent"
  );
  const [couponValueInput, setCouponValueInput] = useState("15");
  const [couponMinOrderInput, setCouponMinOrderInput] = useState("1000");
  const [couponMaxDiscountInput, setCouponMaxDiscountInput] = useState("");
  const [couponUsageLimitInput, setCouponUsageLimitInput] = useState("");
  const [couponExpiresAtInput, setCouponExpiresAtInput] = useState("");
  const [couponDescInput, setCouponDescInput] = useState("");
  const [couponSearch, setCouponSearch] = useState("");
  const [syncingStorefront, setSyncingStorefront] = useState(false);
  const [savingCoupon, setSavingCoupon] = useState(false);

  const [globalSearch, setGlobalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [orderSearch, setOrderSearch] = useState("");
  const [trxLookupInput, setTrxLookupInput] = useState("");
  const [inlineTrxInputs, setInlineTrxInputs] = useState<
    Record<string, string>
  >({});
  const [inlineTrxStatus, setInlineTrxStatus] = useState<
    Record<string, "matched" | "not_match" | undefined>
  >({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [bookingOrderId, setBookingOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [packingSlipOrder, setPackingSlipOrder] = useState<OrderItem | null>(
    null
  );
  const [printSlipQueue, setPrintSlipQueue] = useState<OrderItem[]>([]);

  const [courierDrafts, setCourierDrafts] = useState<
    Record<string, { courierName: string; trackingCode: string }>
  >({});
  const [courierSearch, setCourierSearch] = useState("");
  const [courierPartnerFilter, setCourierPartnerFilter] = useState("All");
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<
    string | null
  >(null);

  const [lastCourierSyncAt, setLastCourierSyncAt] = useState<string>("");
  const [isSyncingCourier, setIsSyncingCourier] = useState<boolean>(false);
  const [courierFeedback, setCourierFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isBulkProcessing, setIsBulkProcessing] = useState<boolean>(false);
  const [bulkCourierResults, setBulkCourierResults] = useState<
    { orderId?: string; ok: boolean; trackingId?: string; error?: string }[]
  >([]);
  const [pendingTrackingByOrder, setPendingTrackingByOrder] = useState<
    Record<string, string>
  >({});
  const [expandedCourierCards, setExpandedCourierCards] = useState<
    Record<string, boolean>
  >({});

  // User Activity Modal State
  const [selectedUserActivity, setSelectedUserActivity] =
    useState<LoggedInUserRecord | null>(null);
    const [userSearch, setUserSearch] = useState("");
    const [activitySearch, setActivitySearch] = useState("");
  const [providerFilter, setProviderFilter] = useState<string>("all");

  // Subscriber Mail Composer State
  const [mailRecipients, setMailRecipients] = useState<string[]>([]);
  const [mailSubject, setMailSubject] = useState("");
  const [mailBody, setMailBody] = useState("");
  const [sendingMail, setSendingMail] = useState(false);

  // Staff Accounts, Password & Permissions State
  const [staffAccounts, setStaffAccounts] =
    useState<StaffAccountItem[]>(DEFAULT_STAFFS);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [newStaffRoleTitle, setNewStaffRoleTitle] = useState("Order Executive");
  const [staffPasswordDrafts, setStaffPasswordDrafts] = useState<
    Record<string, string>
  >({});
  const [updatingStaffPasswordId, setUpdatingStaffPasswordId] = useState<
    string | null
  >(null);
  const [savingStaffPermId, setSavingStaffPermId] = useState<string | null>(
    null
  );
  const [staffActivityFilter, setStaffActivityFilter] = useState("All");

  const [autoDeductStock, setAutoDeductStock] = useState(true);
  const [deductedOrderIds, setDeductedOrderIds] = useState<string[]>([]);

  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState<string>("all");
  const [stockUpdatingId, setStockUpdatingId] = useState<string | null>(null);
  const [flashDiscountInput, setFlashDiscountInput] = useState("15");

  // Add Product Form State
  const [name, setName] = useState("");
  const [subCategory, setSubCategory] = useState<string>("Men's Fashion");
  const category = useMemo(() => deriveMainCategory(subCategory), [subCategory]);
  const [price, setPrice] = useState("");
  const [buyingPrice, setBuyingPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [productImages, setProductImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [processingImage, setProcessingImage] = useState(false);
  const [badge, setBadge] = useState("New Arrival");
  const [sizesText, setSizesText] = useState("M, L, XL");
  const [colorsText, setColorsText] = useState("");
  const [variantStockText, setVariantStockText] = useState("");
  const [flashSaleEnabled, setFlashSaleEnabled] = useState(false);
  const [flashSaleEndsAt, setFlashSaleEndsAt] = useState("");
  const [specs, setSpecs] = useState("");
  const [description, setDescription] = useState("");
  const [stock, setStock] = useState("10");
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(
    null
  );

  // Edit Product Modal State
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null
  );
  const [editName, setEditName] = useState("");
  const [editSubCategory, setEditSubCategory] = useState("Men's Fashion");
  const editCategory = useMemo(
    () => deriveMainCategory(editSubCategory),
    [editSubCategory]
  );
  const [editPrice, setEditPrice] = useState("");
  const [editBuyingPrice, setEditBuyingPrice] = useState("");
  const [editOldPrice, setEditOldPrice] = useState("");
  const [editStock, setEditStock] = useState("10");
  const [editBadge, setEditBadge] = useState("");
  const [editSizesText, setEditSizesText] = useState("");
  const [editColorsText, setEditColorsText] = useState("");
  const [editVariantStockText, setEditVariantStockText] = useState("");
  const [editFlashSaleEnabled, setEditFlashSaleEnabled] = useState(false);
  const [editFlashSaleEndsAt, setEditFlashSaleEndsAt] = useState("");
  const [editSpecs, setEditSpecs] = useState("");
  const [editImagesList, setEditImagesList] = useState<string[]>([]);
  const [editImageUrlInput, setEditImageUrlInput] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delivery & Store Settings State
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(
    DEFAULT_DELIVERY_SETTINGS
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);
  const ordersRef = useRef<OrderItem[]>([]);
  const activityEndpointMissingRef = useRef(false);
  const staffsEndpointMissingRef = useRef(false);
  const couponsEndpointMissingRef = useRef(false);
  const storeSettingsEndpointMissingRef = useRef(false);
  const initialMountRef = useRef(false);

  // Notification Bell State & Alert Sound
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifSoundEnabled, setNotifSoundEnabled] = useState(true);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);
  const notifDropdownRef = useRef<HTMLDivElement | null>(null);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const ordersInitializedRef = useRef(false);

  const playNotificationSound = useCallback(() => {
    if (!notifSoundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
      osc2.frequency.setValueAtTime(1318.51, now + 0.12);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now + 0.12);
      osc1.stop(now + 0.42);
      osc2.stop(now + 0.44);

      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 600);
    } catch {
      // Browser autoplay policy blocks sound until user interaction
    }
  }, [notifSoundEnabled]);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const showToast = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedRead = localStorage.getItem("maveron_admin_read_notifs");
      const savedDismissed = localStorage.getItem(
        "maveron_admin_dismissed_notifs"
      );
      if (savedRead) {
        const parsed = JSON.parse(savedRead);
        if (Array.isArray(parsed)) setReadNotifIds(parsed);
      }
      if (savedDismissed) {
        const parsed = JSON.parse(savedDismissed);
        if (Array.isArray(parsed)) setDismissedNotifIds(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!Array.isArray(orders) || orders.length === 0) return;

    if (!ordersInitializedRef.current) {
      ordersInitializedRef.current = true;
      knownOrderIdsRef.current = new Set(orders.map((o) => o._id));
      return;
    }

    const brandNewOrders = orders.filter(
      (o) => !knownOrderIdsRef.current.has(o._id)
    );
    orders.forEach((o) => knownOrderIdsRef.current.add(o._id));

    if (brandNewOrders.length > 0) {
      playNotificationSound();
      const firstNew = brandNewOrders[0];
      showToast(
        brandNewOrders.length === 1
          ? `নতুন অর্ডার এসেছে: ${firstNew.customerName} (৳${Number(
              firstNew.totalAmount || 0
            ).toLocaleString()})`
          : `${brandNewOrders.length}টি নতুন অর্ডার এসেছে!`
      );
    }
  }, [orders, playNotificationSound, showToast]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [notifOpen]);

  const syncStaffAccountsStorageAndBroadcast = useCallback(
    (list: StaffAccountItem[]) => {
      if (typeof window === "undefined") return;
      try {
        localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STAFFS_STORAGE_KEY,
            newValue: JSON.stringify(list),
          })
        );
        window.dispatchEvent(
          new CustomEvent("maveron:staffs-sync", { detail: list })
        );
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel(STAFFS_BROADCAST_CHANNEL);
          ch.postMessage({ type: "STAFFS_SYNC", staffs: list });
          ch.close();
        }
      } catch {
        // ignore storage/broadcast errors
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const applyIncomingStaffs = (rawList: unknown) => {
      if (!Array.isArray(rawList)) return;
      setStaffAccounts(
        rawList.map((s: StaffAccountItem) => ({
          ...s,
          permissions: {
            ...EMPTY_STAFF_PERMISSIONS,
            ...(s.permissions || {}),
          },
        }))
      );
    };

    const handleStaffStorage = (e: StorageEvent) => {
      if (e.key === STAFFS_STORAGE_KEY && e.newValue) {
        try {
          applyIncomingStaffs(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      ch = new BroadcastChannel(STAFFS_BROADCAST_CHANNEL);
      ch.onmessage = (event) => {
        if (event.data?.type === "STAFFS_SYNC") {
          applyIncomingStaffs(event.data.staffs);
        }
      };
    }

    window.addEventListener("storage", handleStaffStorage);
    return () => {
      window.removeEventListener("storage", handleStaffStorage);
      if (ch) ch.close();
    };
  }, []);

  
  const broadcastStorefrontSync = useCallback(
    async (
      nextSettings: DeliverySettings,
      nextCoupons: CouponItem[],
      notifyToast = false
    ) => {
      if (typeof window === "undefined") return;
      const syncedAt = new Date().toISOString();
      const nextVersion = (Number(nextSettings.syncVersion) || 0) + 1;
      const stampedSettings: DeliverySettings = {
        ...nextSettings,
        syncVersion: nextVersion,
        lastSyncedAt: syncedAt,
      };

      setDeliverySettings(stampedSettings);

      const activeCoupons = nextCoupons.filter((c) => {
        if (!c.active) return false;
        if (
          typeof c.usageLimit === "number" &&
          c.usageLimit > 0 &&
          (c.usedCount || 0) >= c.usageLimit
        ) {
          return false;
        }
        if (c.expiresAt) {
          const exp = new Date(c.expiresAt).getTime();
          if (!Number.isNaN(exp) && exp < Date.now()) return false;
        }
        return true;
      });

      const payload = {
        version: nextVersion,
        syncedAt,
        storeName: stampedSettings.storeName,
        themePreset: stampedSettings.storefrontThemePreset || "maveron-obsidian",
        heroAnnouncement: stampedSettings.heroAnnouncement || "",
        flashSaleDiscountPercent: stampedSettings.flashSaleDiscountPercent,
        flashSaleEndsAt: stampedSettings.flashSaleEndsAt,
        delivery: {
          insideMymensinghCharge: stampedSettings.insideMymensinghCharge,
          outsideMymensinghCharge: stampedSettings.outsideMymensinghCharge,
          freeDeliveryThreshold: stampedSettings.freeDeliveryThreshold,
          minOrderAmount: stampedSettings.minOrderAmount,
          codEnabled: stampedSettings.codEnabled,
          maintenanceMode: stampedSettings.maintenanceMode,
        },
        wallets: {
          bkashNumber: stampedSettings.bkashNumber,
          nagadNumber: stampedSettings.nagadNumber,
          rocketNumber: stampedSettings.rocketNumber,
        },
        coupons: nextCoupons,
        activeCoupons,
      };

      try {
        localStorage.setItem(
          "fg_admin_delivery_settings",
          JSON.stringify(stampedSettings)
        );
        localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(nextCoupons));
        localStorage.setItem(STOREFRONT_SYNC_KEY, JSON.stringify(payload));
        window.dispatchEvent(
          new CustomEvent("maveron:storefront-sync", { detail: payload })
        );
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel(STOREFRONT_BROADCAST_CHANNEL);
          ch.postMessage({ type: "STOREFRONT_SYNC", payload });
          ch.close();
        }
      } catch {
        // ignore storage/channel errors
      }

      const syncCalls: Promise<void>[] = [];
      if (!storeSettingsEndpointMissingRef.current) {
        syncCalls.push(
          fetch("/api/store-settings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(payload),
          })
            .then((res) => {
              if (res.status === 404) {
                storeSettingsEndpointMissingRef.current = true;
              }
            })
            .catch(() => {})
        );
      }

      if (!couponsEndpointMissingRef.current) {
        syncCalls.push(
          fetch("/api/coupons", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ coupons: nextCoupons }),
          })
            .then((res) => {
              if (res.status === 404) {
                couponsEndpointMissingRef.current = true;
              }
            })
            .catch(() => {})
        );
      }

      if (syncCalls.length > 0) {
        await Promise.allSettled(syncCalls);
      }

      if (notifyToast) {
        showToast(
          `স্টোরফ্রন্ট সিঙ্ক সম্পন্ন হয়েছে (v${nextVersion} • ${activeCoupons.length} active coupons)`
        );
      }
    },
    [showToast]
  );

  const activeStaffProfile = useMemo(() => {
    if (adminRole !== "staff") return null;
    const byEmail = adminActorEmail
      ? staffAccounts.find(
          (s) => s.email.toLowerCase() === adminActorEmail.toLowerCase()
        )
      : undefined;
    if (byEmail) return byEmail;

    const byName = adminActorName
      ? staffAccounts.find(
          (s) => s.name.toLowerCase() === adminActorName.toLowerCase()
        )
      : undefined;
    if (byName) return byName;

    return staffAccounts.find((s) => s.active) || staffAccounts[0] || null;
  }, [adminRole, adminActorEmail, adminActorName, staffAccounts]);

  const hasPermission = useCallback(
    (perm: StaffPermissionKey): boolean => {
      if (adminRole === "admin") return true;
      if (!activeStaffProfile || !activeStaffProfile.active) return false;
      return Boolean(activeStaffProfile.permissions?.[perm]);
    },
    [adminRole, activeStaffProfile]
  );

  const rootStyle = useMemo<React.CSSProperties>(
    () => ({
      backgroundColor: isDay ? "#F4F5F7" : "#0B0C0E",
      color: isDay ? "#1E293B" : "#E4E4E7",
    }),
    [isDay]
  );

  const ui = useMemo(() => {
    if (isDay) {
      return {
        pageBg: "bg-[#F4F5F7] text-slate-800",
        sidebarBg: "bg-[#EBEEF2] text-slate-700 border-slate-300/80",
        headerBg: "bg-[#F4F5F7]/95 backdrop-blur-md border-slate-200",
        cardBg: "bg-[#FCFCFD] border-slate-200/90",
        subCardBg: "bg-[#F1F3F6] border-slate-200/80",
        inputBg:
          "bg-white border-slate-300 text-slate-800 placeholder:text-slate-400 focus:border-slate-600",
        mutedInputBg: "bg-[#F1F3F6] border-slate-200 text-slate-800",
        textPrimary: "text-slate-900",
        textSecondary: "text-slate-700",
        textMuted: "text-slate-500",
        divider: "border-slate-200",
        hoverRow: "hover:bg-slate-100/80",
        navActive: "bg-slate-900 text-white font-semibold shadow-2xs",
        navIdle: "text-slate-700 hover:bg-slate-200/70 hover:text-slate-900",
        primaryBtn:
          "bg-slate-900 hover:bg-slate-800 text-white font-semibold",
        secondaryBtn:
          "bg-white hover:bg-slate-100 text-slate-700 border-slate-300",
        footerBg: "bg-[#ECEFF3] border-slate-200 text-slate-500",
        barFill: "bg-slate-800",
        barTrack: "bg-slate-200",
      };
    }
    return {
      pageBg: "bg-[#0B0C0E] text-zinc-200",
      sidebarBg: "bg-[#111317] text-zinc-300 border-zinc-800/80",
      headerBg: "bg-[#0B0C0E]/95 backdrop-blur-md border-zinc-800/80",
      cardBg: "bg-[#13151A] border-zinc-800/80",
      subCardBg: "bg-[#181B21] border-zinc-800/70",
      inputBg:
        "bg-[#181B21] border-zinc-700/80 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400",
      mutedInputBg: "bg-[#181B21] border-zinc-800 text-zinc-200",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-400",
      divider: "border-zinc-800/80",
      hoverRow: "hover:bg-zinc-800/45",
      navActive: "bg-zinc-100 text-zinc-950 font-semibold shadow-2xs",
      navIdle: "text-zinc-300 hover:bg-zinc-800/60 hover:text-zinc-100",
      primaryBtn:
        "bg-zinc-100 hover:bg-white text-zinc-950 font-semibold",
      secondaryBtn:
        "bg-[#181B21] hover:bg-zinc-800 text-zinc-200 border-zinc-700/80",
      footerBg: "bg-[#0F1115] border-zinc-800/80 text-zinc-400",
      barFill: "bg-zinc-200",
      barTrack: "bg-zinc-800",
    };
  }, [isDay]);

  const handleToggleTheme = () => {
    const next: ThemeMode = isDay ? "night" : "day";
    setThemeMode(next);
    applyThemeImmediate(next);
  };

  const appendActivityLog = useCallback(
    (
      type: ActivityLogItem["type"],
      detail: string,
      actor = adminActorName,
      role: ActivityLogItem["role"] = adminRole,
      timestamp = new Date().toISOString()
    ) => {
      const entry: ActivityLogItem = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type,
        actor,
        role,
        detail,
        timestamp,
      };

      setActivityLogs((prev) => {
        const deduped = prev.filter(
          (item) =>
            !(
              item.type === type &&
              item.detail === detail &&
              item.timestamp === timestamp
            )
        );
        const next = [entry, ...deduped].slice(0, 160);
        try {
          localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });

      if (!activityEndpointMissingRef.current) {
        fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(entry),
        })
          .then((res) => {
            if (res.status === 404) {
              activityEndpointMissingRef.current = true;
            }
          })
          .catch(() => {});
      }
    },
    [adminActorName, adminRole]
  );

  const loadLocalReviews = useCallback(
    async (): Promise<CustomerReviewItem[]> => {
      const apiRes = await safeFetchJson(
        `/api/reviews?all=true&t=${Date.now()}`
      );
      if (apiRes.ok) {
        const apiArr = extractArrayFromReviewPayload(apiRes.data);
        const normalized: CustomerReviewItem[] = [];
        const seenIds = new Set<string>();

        apiArr.forEach((item, idx) => {
          const norm = normalizeReviewRecord(item, idx, "api-reviews");
          if (!norm || seenIds.has(norm.id)) return;
          seenIds.add(norm.id);
          normalized.push(norm);
        });

        setReviews(normalized);
        return normalized;
      }

      setReviews([]);
      return [];
    },
    []
  );

  const loadLoggedInUsers = useCallback(
    async (): Promise<LoggedInUserRecord[]> => {
      const mergedMap = new Map<string, LoggedInUserRecord>();

      try {
        const rawRegistered = localStorage.getItem(REGISTERED_ACCOUNTS_KEY);
        if (rawRegistered) {
          const parsedReg = JSON.parse(rawRegistered);
          if (Array.isArray(parsedReg)) {
            parsedReg.forEach((acc: Record<string, unknown>, idx: number) => {
              const email = String(acc?.email || "").trim().toLowerCase();
              if (!email) return;
              mergedMap.set(email, {
                id: `reg-${email}-${idx}`,
                name: String(acc?.name || email.split("@")[0]),
                email,
                provider: String(acc?.provider || "email"),
                district: acc?.district ? String(acc.district) : undefined,
                address: acc?.address ? String(acc.address) : undefined,
                verified: Boolean(acc?.verified ?? true),
                lastActiveAt: acc?.lastActiveAt
                  ? String(acc.lastActiveAt)
                  : acc?.createdAt
                  ? String(acc.createdAt)
                  : undefined,
                isLocalOnly: true,
              });
            });
          }
        }
      } catch (err) {
        console.error("Failed to read registered accounts:", err);
      }

      try {
        const rawCurrent = localStorage.getItem(CUSTOMER_PROFILE_KEY);
        if (rawCurrent) {
          const parsedCur = JSON.parse(rawCurrent);
          const email = String(parsedCur?.email || "").trim().toLowerCase();
          if (email) {
            const prev = mergedMap.get(email);
            mergedMap.set(email, {
              id: prev?.id || `cur-${email}`,
              name: String(
                parsedCur?.name || prev?.name || email.split("@")[0]
              ),
              email,
              provider: String(
                parsedCur?.provider || prev?.provider || "email"
              ),
              district: parsedCur?.district
                ? String(parsedCur.district)
                : prev?.district,
              address: parsedCur?.address
                ? String(parsedCur.address)
                : prev?.address,
              verified: Boolean(parsedCur?.verified ?? prev?.verified ?? true),
              lastActiveAt:
                parsedCur?.loggedInAt ||
                parsedCur?.updatedAt ||
                prev?.lastActiveAt,
              isLocalOnly: true,
            });
          }
        }
      } catch (err) {
        console.error("Failed to read active customer profile:", err);
      }

      const apiRes = await safeFetchJson("/api/users");
      if (apiRes.ok) {
        const data = apiRes.data;
        const apiUsers = Array.isArray(data?.users)
          ? data.users
          : Array.isArray(data?.data)
          ? data.data
          : [];
        apiUsers.forEach((u: unknown, idx: number) => {
          if (!u || typeof u !== "object") return;
          const rec = u as Record<string, unknown>;
          const email = String(rec?.email || "").trim().toLowerCase();
          if (!email) return;
          const prev = mergedMap.get(email);
          mergedMap.set(email, {
            id: String(rec?._id || rec?.id || prev?.id || `api-user-${idx}`),
            name: String(rec?.name || prev?.name || email.split("@")[0]),
            email,
            provider: String(rec?.provider || prev?.provider || "email"),
            district: rec?.district ? String(rec.district) : prev?.district,
            address: rec?.address ? String(rec.address) : prev?.address,
            verified: Boolean(rec?.verified ?? prev?.verified ?? true),
            lastActiveAt: String(
              rec?.lastLoginAt ||
                rec?.updatedAt ||
                rec?.createdAt ||
                prev?.lastActiveAt ||
                ""
            ),
            isLocalOnly: false,
          });
        });
      }

      const list = Array.from(mergedMap.values());
      setLoggedInUsers(list);
      return list;
    },
    []
  );

  const buildTimelineFromSources = useCallback(
    (
      loadedOrders: OrderItem[],
      loadedReviews: CustomerReviewItem[],
      loadedUsers: LoggedInUserRecord[]
    ) => {
      const persisted: ActivityLogItem[] = [];
      try {
        const rawAct = localStorage.getItem(ACTIVITY_STORAGE_KEY);
        if (rawAct) {
          const parsed = JSON.parse(rawAct);
          if (Array.isArray(parsed)) {
            parsed.forEach((item: unknown, idx: number) => {
              if (!item || typeof item !== "object") return;
              const rec = item as Record<string, unknown>;
              if (rec?.type && rec?.detail) {
                persisted.push({
                  id: String(rec.id || `stored-act-${idx}`),
                  type: rec.type as ActivityLogItem["type"],
                  actor: String(rec.actor || "System"),
                  role: (rec.role as ActivityLogItem["role"]) || "admin",
                  detail: String(rec.detail),
                  timestamp: String(rec.timestamp || new Date().toISOString()),
                });
              }
            });
          }
        }
      } catch {
        // ignore
      }

      const derived: ActivityLogItem[] = [...persisted];

      for (const u of loadedUsers) {
        if (u.lastActiveAt) {
          derived.push({
            id: `login-${u.id}-${u.lastActiveAt}`,
            type: "Login",
            actor: `${u.name} (${u.email})`,
            role: "customer",
            detail: `Logged in via ${u.provider.toUpperCase()}`,
            timestamp: u.lastActiveAt,
          });
        }
      }

      for (const ord of loadedOrders) {
        const ordTime = ord.createdAt || new Date().toISOString();
        if (ord.checkoutAt && ord.checkoutAt !== ord.createdAt) {
          derived.push({
            id: `checkout-${ord._id}`,
            type: "Checkout",
            actor: `${ord.customerName} (${ord.phone})`,
            role: "customer",
            detail: `Checkout initiated for ৳${Number(
              ord.totalAmount || 0
            ).toLocaleString()}`,
            timestamp: ord.checkoutAt,
          });
        }
        derived.push({
          id: `order-${ord._id}`,
          type: "Order",
          actor: `${ord.customerName} (${ord.phone})`,
          role: "customer",
          detail: `Order #${ord._id.slice(-6)} placed — ৳${Number(
            ord.totalAmount || 0
          ).toLocaleString()} [${ord.status || "Pending"}]`,
          timestamp: ordTime,
        });
      }

      for (const rev of loadedReviews) {
        if (rev.createdAt) {
          derived.push({
            id: `review-${rev.id}`,
            type: "Review",
            actor: rev.name,
            role: "customer",
            detail: `Posted ${rev.rating}★ review: "${rev.comment.slice(0, 60)}"`,
            timestamp: rev.createdAt,
          });
        }
      }

      const mapById = new Map<string, ActivityLogItem>();
      for (const item of derived) {
        if (!mapById.has(item.id)) {
          mapById.set(item.id, item);
        }
      }

      const sorted = Array.from(mapById.values()).sort(
        (a, b) =>
          parseOrderDate(b.timestamp).getTime() -
          parseOrderDate(a.timestamp).getTime()
      );
      setActivityLogs(sorted);
    },
    []
  );

  const fetchDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const shouldFetchActivity = !activityEndpointMissingRef.current;
      const shouldFetchStaffs = !staffsEndpointMissingRef.current;

      const [prodRes, ordRes, subRes, actRes, stRes, cpnRes] =
        await Promise.all([
          safeFetchJson("/api/products"),
          safeFetchJson("/api/orders"),
          safeFetchJson("/api/subscribers"),
          shouldFetchActivity
            ? safeFetchJson("/api/activity")
            : Promise.resolve({
                ok: false,
                status: 404,
                data: {} as Record<string, unknown>,
              }),
          shouldFetchStaffs
            ? safeFetchJson("/api/staffs")
            : Promise.resolve({
                ok: false,
                status: 404,
                data: {} as Record<string, unknown>,
              }),
          safeFetchJson(`/api/admin/coupons?t=${Date.now()}`),
        ]);

      if (shouldFetchActivity && actRes.status === 404) {
        activityEndpointMissingRef.current = true;
      }
      if (shouldFetchStaffs && stRes.status === 404) {
        staffsEndpointMissingRef.current = true;
      }

      if (ordRes.status === 401) {
        try {
          sessionStorage.removeItem("admin_authed");
          sessionStorage.removeItem(ACTIVE_SESSION_PROFILE_KEY);
        } catch {
          // ignore
        }
        setIsAuthenticated(false);
        setAuthChecked(true);
        showToast("অ্যাডমিন সেশন যাচাই করা যায়নি—আবার লগইন করুন");
        return;
      }

      const prodData = prodRes.data;
      const ordData = ordRes.data;
      const subData = subRes.data;
      const actData = actRes.data;
      const stData = stRes.data;
      const cpnData = cpnRes.data;

      let resolvedOrders = ordersRef.current;

      if (prodRes.ok && prodData.success && Array.isArray(prodData.products)) {
        setProducts(prodData.products as ProductItem[]);
      }

      if (ordRes.ok && ordData.success && Array.isArray(ordData.orders)) {
        resolvedOrders = ordData.orders as OrderItem[];
        ordersRef.current = resolvedOrders;
        setOrders(resolvedOrders);
      }

      if (subRes.ok && subData.success && Array.isArray(subData.subscribers)) {
        setSubscribers(subData.subscribers as SubscriberItem[]);
      }

      if (cpnRes.ok && cpnData.success && Array.isArray(cpnData.coupons)) {
        const normalizedCoupons = cpnData.coupons
          .map((item, idx) => normalizeCouponRecord(item, idx))
          .filter((c): c is CouponItem => Boolean(c));
        setCoupons(normalizedCoupons);
        try {
          localStorage.setItem(
            COUPONS_STORAGE_KEY,
            JSON.stringify(normalizedCoupons)
          );
        } catch {
          // ignore
        }
      }

      if (actRes.ok && actData?.success && Array.isArray(actData.logs)) {
        try {
          localStorage.setItem(
            ACTIVITY_STORAGE_KEY,
            JSON.stringify(actData.logs)
          );
        } catch {
          // ignore
        }
      }

      if (stRes.ok && stData?.success && Array.isArray(stData.staffs)) {
        const loadedStaffs = stData.staffs as StaffAccountItem[];
        if (loadedStaffs.length > 0) {
          setStaffAccounts((prev) => {
            const localByEmail = new Map(
              prev.map((p) => [p.email.toLowerCase(), p])
            );
            const merged = loadedStaffs.map((srv) => {
              const localMatch = localByEmail.get(srv.email.toLowerCase());
              return {
                ...srv,
                password: srv.password || localMatch?.password,
                permissions: {
                  ...EMPTY_STAFF_PERMISSIONS,
                  ...(srv.permissions || {}),
                },
              };
            });
            try {
              localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore
            }
            return merged;
          });
        }
      }

      const [latestReviews, latestUsers] = await Promise.all([
        loadLocalReviews(),
        loadLoggedInUsers(),
      ]);

      buildTimelineFromSources(resolvedOrders, latestReviews, latestUsers);

      if (!prodRes.ok && !ordRes.ok) {
        showToast("ডাটা লোড করতে সমস্যা হয়েছে");
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
      showToast("ডাটা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoadingData(false);
    }
  }, [
    buildTimelineFromSources,
    loadLocalReviews,
    loadLoggedInUsers,
    showToast,
  ]);

  const adminNotifications = useMemo(() => {
    const list: {
      id: string;
      title: string;
      subtitle: string;
      time?: string;
      badge: string;
      tone: "order" | "alert" | "info";
      orderId?: string;
      targetSection: AdminSection;
    }[] = [];

    for (const ord of orders.slice(0, 15)) {
      const st = ord.status || "Pending";
      if (st === "Pending") {
        list.push({
          id: `ord-pending-${ord._id}`,
          title: `New Order #${ord._id.slice(-6)} — ${ord.customerName}`,
          subtitle: `${ord.phone} • ৳${Number(
            ord.totalAmount || 0
          ).toLocaleString()}`,
          time: ord.createdAt,
          badge: "Pending",
          tone: "order",
          orderId: ord._id,
          targetSection: "orders",
        });
      }
    }

    for (const log of activityLogs.slice(0, 12)) {
      if (
        log.type === "Order" ||
        log.type === "Courier" ||
        log.type === "Audit"
      ) {
        list.push({
          id: `act-${log.id}`,
          title: `${log.type}: ${log.detail}`,
          subtitle: `By ${log.actor}`,
          time: log.timestamp,
          badge: log.type,
          tone: log.type === "Courier" ? "info" : "alert",
          targetSection: log.type === "Courier" ? "courier" : "activity",
        });
      }
    }

    return list
      .filter((item) => !dismissedNotifIds.includes(item.id))
      .slice(0, 18);
  }, [orders, activityLogs, dismissedNotifIds]);

  const unreadNotifCount = useMemo(() => {
    return adminNotifications.filter((n) => !readNotifIds.includes(n.id))
      .length;
  }, [adminNotifications, readNotifIds]);

  const handleMarkAllNotifsRead = () => {
    const allIds = adminNotifications.map((n) => n.id);
    const merged = Array.from(new Set([...readNotifIds, ...allIds]));
    setReadNotifIds(merged);
    try {
      localStorage.setItem("maveron_admin_read_notifs", JSON.stringify(merged));
    } catch {
      // ignore
    }
  };

  const handleClearAllNotifs = () => {
    const allIds = adminNotifications.map((n) => n.id);
    const merged = Array.from(new Set([...dismissedNotifIds, ...allIds]));
    setDismissedNotifIds(merged);
    try {
      localStorage.setItem(
        "maveron_admin_dismissed_notifs",
        JSON.stringify(merged)
      );
    } catch {
      // ignore
    }
  };

  const handleOpenNotification = (item: (typeof adminNotifications)[number]) => {
    if (!readNotifIds.includes(item.id)) {
      const nextRead = [...readNotifIds, item.id];
      setReadNotifIds(nextRead);
      try {
        localStorage.setItem(
          "maveron_admin_read_notifs",
          JSON.stringify(nextRead)
        );
      } catch {
        // ignore
      }
    }

    if (item.orderId) {
      const matchedOrd = orders.find((o) => o._id === item.orderId);
      if (matchedOrd) {
        setSelectedOrder(matchedOrd);
      }
    }

    if (hasPermission(item.targetSection as StaffPermissionKey)) {
      handleSelectSection(item.targetSection);
    }
    setNotifOpen(false);
  };

  useEffect(() => {
    if (initialMountRef.current) return;
    initialMountRef.current = true;

    setCurrentDate(new Date());

    const resolvedTheme = readThemeFromBrowser();
    setThemeMode(resolvedTheme);
    applyThemeImmediate(resolvedTheme);

    const resolvedSection = readPersistedSectionFromBrowser();
    setActiveSection(resolvedSection);
    persistSection(resolvedSection);

    try {
      const savedDeducted = localStorage.getItem("fg_admin_deducted_orders");
      if (savedDeducted) {
        const parsedDeducted = JSON.parse(savedDeducted);
        if (Array.isArray(parsedDeducted)) {
          setDeductedOrderIds(parsedDeducted);
        }
      }

      const savedCoupons = localStorage.getItem(COUPONS_STORAGE_KEY);
      if (savedCoupons) {
        const parsedCoupons = JSON.parse(savedCoupons);
        if (Array.isArray(parsedCoupons) && parsedCoupons.length > 0) {
          const norm = parsedCoupons
            .map((item, idx) => normalizeCouponRecord(item, idx))
            .filter((c): c is CouponItem => Boolean(c));
          if (norm.length > 0) {
            setCoupons(norm);
          }
        }
      }

      const savedStaffs = localStorage.getItem(STAFFS_STORAGE_KEY);
      if (savedStaffs) {
        const parsedStaffs = JSON.parse(savedStaffs);
        if (Array.isArray(parsedStaffs) && parsedStaffs.length > 0) {
          setStaffAccounts(
            parsedStaffs.map((s: StaffAccountItem) => ({
              ...s,
              permissions: {
                ...EMPTY_STAFF_PERMISSIONS,
                ...(s.permissions || {}),
              },
            }))
          );
        }
      }

      const savedSessionProfile = sessionStorage.getItem(
        ACTIVE_SESSION_PROFILE_KEY
      );
      if (savedSessionProfile) {
        const parsedProfile = JSON.parse(savedSessionProfile);
        if (parsedProfile?.role === "staff" || parsedProfile?.role === "admin") {
          setAdminRole(parsedProfile.role);
        }
        if (parsedProfile?.name) {
          setAdminActorName(String(parsedProfile.name));
        }
        if (parsedProfile?.email) {
          setAdminActorEmail(String(parsedProfile.email));
        }
      }

      const savedSettings = localStorage.getItem("fg_admin_delivery_settings");
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        const mergedSettings: DeliverySettings = {
          ...DEFAULT_DELIVERY_SETTINGS,
          ...parsed,
          insideMymensinghCharge: Number(
            parsed.insideMymensinghCharge ?? parsed.insideDhakaCharge ?? 70
          ),
          outsideMymensinghCharge: Number(
            parsed.outsideMymensinghCharge ?? parsed.outsideDhakaCharge ?? 130
          ),
          freeDeliveryThreshold: Number(parsed.freeDeliveryThreshold ?? 0),
          bkashNumber: String(
            parsed.bkashNumber || DEFAULT_DELIVERY_SETTINGS.bkashNumber
          ),
          nagadNumber: String(
            parsed.nagadNumber || DEFAULT_DELIVERY_SETTINGS.nagadNumber
          ),
          rocketNumber: String(
            parsed.rocketNumber || DEFAULT_DELIVERY_SETTINGS.rocketNumber
          ),
          flashSaleDiscountPercent: Number(
            parsed.flashSaleDiscountPercent ?? 15
          ),
          flashSaleEndsAt: String(parsed.flashSaleEndsAt || ""),
          minOrderAmount: Number(parsed.minOrderAmount ?? 0),
          heroAnnouncement: String(parsed.heroAnnouncement || ""),
          storefrontThemePreset:
            parsed.storefrontThemePreset === "maveron-ivory"
              ? "maveron-ivory"
              : "maveron-obsidian",
          syncVersion: Number(parsed.syncVersion ?? 1),
          lastSyncedAt: String(parsed.lastSyncedAt || ""),
        };
        setDeliverySettings(mergedSettings);
        setFlashDiscountInput(String(mergedSettings.flashSaleDiscountPercent));
      }
      void loadLocalReviews();
      void loadLoggedInUsers();
    } catch (err) {
      console.error("Failed to load admin settings:", err);
    }

    let authed = false;
    try {
      authed = sessionStorage.getItem("admin_authed") === "true";
    } catch {
      authed = false;
    }

    setIsAuthenticated(authed);
    setAuthChecked(true);

    if (authed) {
      void fetchDashboardData();
    }

    const handleHashOrPop = () => {
      const nextSec = readPersistedSectionFromBrowser();
      setActiveSection(nextSec);
    };

    window.addEventListener("hashchange", handleHashOrPop);
    window.addEventListener("popstate", handleHashOrPop);
    return () => {
      window.removeEventListener("hashchange", handleHashOrPop);
      window.removeEventListener("popstate", handleHashOrPop);
    };
  }, [fetchDashboardData, loadLocalReviews, loadLoggedInUsers]);

  // Enforce strict staff permission guard on activeSection so no section is accessible by default
  useEffect(() => {
    if (!authChecked || !isAuthenticated || adminRole !== "staff") return;
    if (!activeStaffProfile) return;

    const isAllowedCurrent = Boolean(
      activeStaffProfile.active &&
        activeStaffProfile.permissions?.[activeSection as StaffPermissionKey]
    );
    if (!isAllowedCurrent) {
      const firstPermitted = VALID_SECTIONS.find((sec) =>
        Boolean(activeStaffProfile.permissions?.[sec])
      );
      if (firstPermitted && firstPermitted !== activeSection) {
        setActiveSection(firstPermitted);
        persistSection(firstPermitted);
      }
    }
  }, [
    authChecked,
    isAuthenticated,
    adminRole,
    activeStaffProfile,
    activeSection,
  ]);

 const getAdminAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (typeof window !== "undefined") {
    const token =
      window.localStorage.getItem("adminToken") ||
      window.localStorage.getItem("admin_token") ||
      window.sessionStorage.getItem("adminToken") ||
      window.sessionStorage.getItem("admin_token") ||
      "";

    if (token.trim()) {
      headers.Authorization = `Bearer ${token.trim()}`;
      headers["x-admin-key"] = token.trim();
    }
  }

  return headers;
};

const handleCreateCoupon = async (e: React.FormEvent) => {
  e.preventDefault();
  const cleanedCode = couponCodeInput
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  const numericVal = Math.max(1, Number(couponValueInput) || 0);
  const minOrder = Math.max(0, Number(couponMinOrderInput) || 0);
  const maxDisc =
    couponMaxDiscountInput.trim() && Number(couponMaxDiscountInput) > 0
      ? Number(couponMaxDiscountInput)
      : undefined;
  const uLimit =
    couponUsageLimitInput.trim() && Number(couponUsageLimitInput) > 0
      ? Number(couponUsageLimitInput)
      : null;

  if (!cleanedCode || numericVal <= 0) {
    showToast("সঠিক কুপন কোড এবং ডিসকাউন্ট ভ্যালু দিন");
    return;
  }

  const finalValue =
    couponTypeInput === "percent" ? Math.min(90, numericVal) : numericVal;
  const apiDiscountType =
    couponTypeInput === "fixed" ? "fixed" : "percentage";
  const noteText = couponDescInput.trim();

  setSavingCoupon(true);
  try {
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: getAdminAuthHeaders(),
      credentials: "include",
      body: JSON.stringify({
        code: cleanedCode,
        discountType: apiDiscountType,
        discountValue: finalValue,
        minOrderAmount: minOrder,
        maxDiscountAmount: maxDisc,
        usageLimit: uLimit,
        expiresAt: couponExpiresAtInput || null,
        description: noteText || undefined,
        isActive: true,
      }),
    });

    const data = await safeParseJson(res);
    if (!res.ok || !data.success) {
      showToast(String(data.message || "কুপন ডাটাবেজে সেভ করা যায়নি"));
      return;
    }

    const createdRecord =
      normalizeCouponRecord(data.coupon, 0) || {
        id: `cpn-${Date.now()}`,
        code: cleanedCode,
        type: couponTypeInput,
        value: finalValue,
        minOrderAmount: minOrder,
        maxDiscount: maxDisc,
        usageLimit: uLimit || undefined,
        usedCount: 0,
        expiresAt: couponExpiresAtInput || undefined,
        active: true,
        description:
          noteText ||
          (couponTypeInput === "percent"
            ? `${finalValue}% off above ৳${minOrder}`
            : `৳${finalValue} off above ৳${minOrder}`),
      };

    const nextCoupons = [
      createdRecord,
      ...coupons.filter((c) => c.code !== cleanedCode),
    ];
    setCoupons(nextCoupons);
    setCouponCodeInput("");
    setCouponDescInput("");
    setCouponMaxDiscountInput("");
    setCouponUsageLimitInput("");
    setCouponExpiresAtInput("");

    appendActivityLog(
      "Audit",
      `Created & synced coupon "${cleanedCode}" (${
        createdRecord.type === "percent"
          ? `${createdRecord.value}%`
          : `৳${createdRecord.value}`
      })`
    );
    await broadcastStorefrontSync(deliverySettings, nextCoupons, true);
  } catch (err) {
    console.error("Create coupon error:", err);
    showToast("কুপন সেভ করতে সমস্যা হয়েছে");
  } finally {
    setSavingCoupon(false);
  }
};

 const handleToggleCouponActive = async (id: string) => {
  const target = coupons.find((c) => c.id === id);
  if (!target) return;
  const nextActive = !target.active;

  try {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: getAdminAuthHeaders(),
      credentials: "include",
      body: JSON.stringify({ id, isActive: nextActive }),
    });
    const data = await safeParseJson(res);
    if (!res.ok || !data.success) {
      showToast(String(data.message || "কুপন স্ট্যাটাস আপডেট হয়নি"));
      return;
    }

    const nextCoupons = coupons.map((c) =>
      c.id === id ? { ...c, active: nextActive } : c
    );
    setCoupons(nextCoupons);
    appendActivityLog(
      "Audit",
      `Coupon "${target.code}" ${
        nextActive ? "activated" : "paused"
      } & synced`
    );
    await broadcastStorefrontSync(deliverySettings, nextCoupons, true);
  } catch (err) {
    console.error("Toggle coupon error:", err);
    showToast("কুপন স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
  }
};

 const handleDeleteCoupon = async (id: string) => {
  const target = coupons.find((c) => c.id === id);
  if (!target) return;

  try {
    const res = await fetch(
      `/api/admin/coupons?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: getAdminAuthHeaders(),
        credentials: "include",
      }
    );
    const data = await safeParseJson(res);
    if (!res.ok || !data.success) {
      showToast(String(data.message || "কুপন ডিলিট হয়নি"));
      return;
    }

    const nextCoupons = coupons.filter((c) => c.id !== id);
    setCoupons(nextCoupons);
    appendActivityLog("Audit", `Deleted coupon "${target.code}" & synced`);
    await broadcastStorefrontSync(deliverySettings, nextCoupons, true);
  } catch (err) {
    console.error("Delete coupon error:", err);
    showToast("কুপন ডিলিট করতে সমস্যা হয়েছে");
  }
};

  const handleManualStorefrontSync = async () => {
    setSyncingStorefront(true);
    try {
      await fetchDashboardData();
      appendActivityLog(
        "Audit",
        `Manual storefront sync triggered for ${
          deliverySettings.storeName || BRAND_NAME
        } (${coupons.filter((c) => c.active).length} active coupons)`
      );
      await broadcastStorefrontSync(deliverySettings, coupons, true);
    } finally {
      setSyncingStorefront(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const cleanEmail = loginEmail.trim().toLowerCase();

    if (loginMode === "staff" && !cleanEmail) {
      setAuthError("স্টাফ ইমেইল প্রদান করুন");
      return;
    }

    if (!password) {
      setAuthError("পাসওয়ার্ড প্রদান করুন");
      return;
    }

    setAuthLoading(true);
    try {
      let currentStaffPool: StaffAccountItem[] = [...staffAccounts];
      try {
        const rawLocalStaffs = localStorage.getItem(STAFFS_STORAGE_KEY);
        if (rawLocalStaffs) {
          const parsedLocal = JSON.parse(rawLocalStaffs);
          if (Array.isArray(parsedLocal) && parsedLocal.length > 0) {
            currentStaffPool = parsedLocal.map((s: StaffAccountItem) => ({
              ...s,
              permissions: {
                ...EMPTY_STAFF_PERMISSIONS,
                ...(s.permissions || {}),
              },
            }));
          }
        }
      } catch {
        // ignore storage errors
      }

      if (loginMode === "staff") {
        const matchedStaff = currentStaffPool.find(
          (s) => s.email.trim().toLowerCase() === cleanEmail
        );

        if (matchedStaff && !matchedStaff.active) {
          setAuthError(
            "আপনার স্টাফ অ্যাকাউন্টটি Suspended করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।"
          );
          setAuthLoading(false);
          return;
        }

        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            email: cleanEmail,
            password,
            role: "staff",
          }),
        });
        const data = await safeParseJson(res);
        const userObj =
          data.user && typeof data.user === "object"
            ? (data.user as Record<string, unknown>)
            : null;

        const localPasswordMatches = Boolean(
          matchedStaff &&
            matchedStaff.active &&
            matchedStaff.password &&
            matchedStaff.password === password
        );

        if (data.success || localPasswordMatches) {
          const resolvedRole: AdminRole = "staff";
          const resolvedEmail = String(
            userObj?.email || data.email || matchedStaff?.email || cleanEmail
          )
            .trim()
            .toLowerCase();

          const syncedStaff =
            currentStaffPool.find(
              (s) => s.email.trim().toLowerCase() === resolvedEmail
            ) || matchedStaff;

          if (syncedStaff && !syncedStaff.active) {
            setAuthError("আপনার স্টাফ অ্যাকাউন্টটি Suspended করা হয়েছে।");
            setAuthLoading(false);
            return;
          }

          const resolvedActor = String(
            userObj?.name ||
              syncedStaff?.name ||
              data.adminId ||
              "Staff Member"
          );

          const nowIso = new Date().toISOString();
          const updatedStaffPool = currentStaffPool.map((st) =>
            st.email.trim().toLowerCase() === resolvedEmail
              ? {
                  ...st,
                  lastActiveAt: nowIso,
                  permissions: {
                    ...EMPTY_STAFF_PERMISSIONS,
                    ...(st.permissions || {}),
                    ...(userObj?.permissions &&
                    typeof userObj.permissions === "object"
                      ? (userObj.permissions as Partial<
                          Record<StaffPermissionKey, boolean>
                        >)
                      : {}),
                  },
                }
              : st
          );

          if (
            !updatedStaffPool.some(
              (st) => st.email.trim().toLowerCase() === resolvedEmail
            )
          ) {
            const serverPerms: Record<StaffPermissionKey, boolean> = {
              ...EMPTY_STAFF_PERMISSIONS,
              ...(userObj?.permissions && typeof userObj.permissions === "object"
                ? (userObj.permissions as Partial<
                    Record<StaffPermissionKey, boolean>
                  >)
                : {}),
            };
            updatedStaffPool.unshift({
              id: String(userObj?.id || `staff-${Date.now()}`),
              name: resolvedActor,
              email: resolvedEmail,
              roleTitle: String(userObj?.roleTitle || "Store Staff"),
              active: true,
              hasPassword: true,
              lastActiveAt: nowIso,
              permissions: serverPerms,
            });
          }

          setStaffAccounts(updatedStaffPool);
          syncStaffAccountsStorageAndBroadcast(updatedStaffPool);
          try {
            sessionStorage.setItem("admin_authed", "true");
            sessionStorage.setItem(
              ACTIVE_SESSION_PROFILE_KEY,
              JSON.stringify({
                role: resolvedRole,
                name: resolvedActor,
                email: resolvedEmail,
              })
            );
          } catch {
            // ignore
          }

          setAdminRole(resolvedRole);
          setAdminActorName(resolvedActor);
          setAdminActorEmail(resolvedEmail);
          setIsAuthenticated(true);
          setAuthChecked(true);
          setPassword("");
          setLoginEmail("");

          // Only open sections explicitly enabled for this staff (no default section)
          const activeProfile = updatedStaffPool.find(
            (st) => st.email.trim().toLowerCase() === resolvedEmail
          );
          const candidateSec = readPersistedSectionFromBrowser();
          const firstPermittedSec = VALID_SECTIONS.find((sec) =>
            Boolean(activeProfile?.permissions?.[sec])
          );
          const allowedSec: AdminSection = activeProfile?.permissions?.[
            candidateSec
          ]
            ? candidateSec
            : firstPermittedSec || "overview";

          setActiveSection(allowedSec);
          persistSection(allowedSec);
          appendActivityLog(
            "Login",
            `Signed in to Admin Panel (STAFF • ${resolvedEmail})`,
            resolvedActor,
            resolvedRole
          );
          void fetchDashboardData();
        } else {
          setAuthError(
            String(data.message || "ভুল স্টাফ ইমেইল অথবা পাসওয়ার্ড!")
          );
        }
      } else {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            password,
            role: "admin",
          }),
        });
        const data = await safeParseJson(res);
        const userObj =
          data.user && typeof data.user === "object"
            ? (data.user as Record<string, unknown>)
            : null;

        if (data.success) {
          const resolvedRole: AdminRole = "admin";
          const resolvedActor = String(
            userObj?.name || data.adminId || "Store Owner"
          );
          const resolvedEmail = String(userObj?.email || data.email || "").trim();

          setAdminRole(resolvedRole);
          setAdminActorName(resolvedActor);
          setAdminActorEmail(resolvedEmail);

          try {
            sessionStorage.setItem("admin_authed", "true");
            sessionStorage.setItem(
              ACTIVE_SESSION_PROFILE_KEY,
              JSON.stringify({
                role: resolvedRole,
                name: resolvedActor,
                email: resolvedEmail,
              })
            );
          } catch {
            // ignore
          }
          setIsAuthenticated(true);
          setAuthChecked(true);
          setPassword("");
          setLoginEmail("");
          const sec = readPersistedSectionFromBrowser();
          setActiveSection(sec);
          persistSection(sec);
          appendActivityLog(
            "Login",
            `Signed in to Admin Panel (ADMIN${
              resolvedEmail ? ` • ${resolvedEmail}` : ""
            })`,
            resolvedActor,
            resolvedRole
          );
          void fetchDashboardData();
        } else {
          setAuthError(String(data.message || "ভুল অ্যাডমিন পাসওয়ার্ড!"));
        }
      }
    } catch {
      setAuthError("লগইন করতে সমস্যা হয়েছে");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    appendActivityLog(
      "Login",
      `Logged out from Admin Panel (${adminRole.toUpperCase()})`,
      adminActorName,
      adminRole
    );
    try {
      await fetch("/api/admin/login", {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // ignore
    }
    try {
      sessionStorage.removeItem("admin_authed");
      sessionStorage.removeItem(ACTIVE_SESSION_PROFILE_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    setAuthChecked(true);
  };

  const handleSubCategoryChange = (nextSubCat: string) => {
    setSubCategory(nextSubCat);
    const nextMain = deriveMainCategory(nextSubCat);
    if (nextMain === "fashion") {
      if (isGarmentOrFootwearWithSizes(nextSubCat)) {
        setSizesText(getDefaultSizesForSubCategory(nextSubCat).join(", "));
      } else {
        setSizesText("");
      }
      if (badge === "1 Year Warranty") {
        setBadge("New Arrival");
      }
    } else if (badge === "New Arrival") {
      setBadge("1 Year Warranty");
    }
  };

  const handleMultipleFilesChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "add" | "edit" = "add"
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    if (validFiles.length === 0) {
      showToast("দয়া করে বৈধ ছবি ফাইল সিলেক্ট করুন");
      return;
    }

    setProcessingImage(true);
    try {
      const compressedList: string[] = [];
      for (const file of validFiles) {
        const dataUrl = await compressImageToDataUrl(file, 900, 0.78);
        compressedList.push(dataUrl);
      }

      if (target === "add") {
        setProductImages((prev) => {
          const merged = [...prev];
          for (const url of compressedList) {
            if (!merged.includes(url)) merged.push(url);
          }
          return merged;
        });
      } else {
        setEditImagesList((prev) => {
          const merged = [...prev];
          for (const url of compressedList) {
            if (!merged.includes(url)) merged.push(url);
          }
          return merged;
        });
      }

      showToast(`${compressedList.length}টি ছবি যুক্ত হয়েছে`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "ছবি প্রসেস করতে সমস্যা হয়েছে";
      console.error("Image upload error:", err);
      showToast(msg);
    } finally {
      setProcessingImage(false);
      if (target === "add" && fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      if (target === "edit" && editFileInputRef.current) {
        editFileInputRef.current.value = "";
      }
    }
  };

  const handleAddImageUrl = (target: "add" | "edit") => {
    const raw =
      target === "add" ? imageUrlInput.trim() : editImageUrlInput.trim();
    if (!raw) return;

    const urls = raw
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    if (urls.length === 0) return;

    if (target === "add") {
      setProductImages((prev) => {
        const next = [...prev];
        for (const u of urls) {
          if (!next.includes(u)) next.push(u);
        }
        return next;
      });
      setImageUrlInput("");
    } else {
      setEditImagesList((prev) => {
        const next = [...prev];
        for (const u of urls) {
          if (!next.includes(u)) next.push(u);
        }
        return next;
      });
      setEditImageUrlInput("");
    }
    showToast(`${urls.length}টি Image URL যুক্ত হয়েছে`);
  };

  const handleRemoveImageAt = (index: number, target: "add" | "edit") => {
    if (target === "add") {
      setProductImages((prev) => prev.filter((_, i) => i !== index));
    } else {
      setEditImagesList((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleMakePrimaryImage = (index: number, target: "add" | "edit") => {
    if (index === 0) return;
    if (target === "add") {
      setProductImages((prev) => {
        const copy = [...prev];
        const [picked] = copy.splice(index, 1);
        return [picked, ...copy];
      });
    } else {
      setEditImagesList((prev) => {
        const copy = [...prev];
        const [picked] = copy.splice(index, 1);
        return [picked, ...copy];
      });
    }
    showToast("Main ছবি আপডেট করা হয়েছে");
  };

  const handleClearAllAddImages = () => {
    setProductImages([]);
    setImageUrlInput("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getFinalAddImages = (): string[] => {
    const list = [...productImages];
    const pendingUrls = imageUrlInput
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);
    for (const u of pendingUrls) {
      if (!list.includes(u)) list.push(u);
    }
    return list;
  };

  const parseVariantStockMap = (
    rawText: string,
    fallbackStock: number
  ): Record<string, number> => {
    const map: Record<string, number> = {};
    for (const part of rawText.split(",")) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const [k, v] = cleaned.split(":");
      if (k && v !== undefined) {
        const qty = Math.max(0, Number(v.trim()) || 0);
        map[k.trim()] = qty;
      }
    }
    if (Object.keys(map).length === 0) {
      map.Default = fallbackStock;
    }
    return map;
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission("products")) {
      showToast("আপনার Products ম্যানেজ করার পারমিশন নেই");
      return;
    }
    const finalImages = getFinalAddImages();
    if (!name.trim() || !price || finalImages.length === 0) {
      showToast("প্রোডাক্টের নাম, দাম এবং অন্তত ১টি ছবি দিন");
      return;
    }

    setCreatingProduct(true);

    const parsedSizes =
      category === "fashion" && isGarmentOrFootwearWithSizes(subCategory)
        ? parseCommaList(sizesText)
        : [];
    const parsedColors = parseCommaList(colorsText);
    const colorImageMap = buildColorImageMap(parsedColors, finalImages);
    const totalStockNum = Math.max(0, Number(stock) || 0);
    const numericPrice = Number(price);
    const flashPct = Math.max(
      1,
      Math.min(80, Number(flashDiscountInput) || 15)
    );
    const computedOldPrice = oldPrice
      ? Number(oldPrice)
      : flashSaleEnabled
      ? Math.round(numericPrice / (1 - flashPct / 100))
      : undefined;

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          category,
          subCategory,
          price: numericPrice,
          oldPrice: computedOldPrice,
          buyingPrice: Number(buyingPrice || 0),
          image: finalImages[0],
          images: finalImages,
          colorImages:
            Object.keys(colorImageMap).length > 0 ? colorImageMap : undefined,
          badge:
            flashSaleEnabled && !badge.trim()
              ? "Flash Sale"
              : badge.trim() || undefined,
          sizes: parsedSizes.length > 0 ? parsedSizes : undefined,
          colors: parsedColors.length > 0 ? parsedColors : undefined,
          variantStock: parseVariantStockMap(variantStockText, totalStockNum),
          flashSale: {
            enabled: flashSaleEnabled,
            discountPercent: flashPct,
            endsAt: flashSaleEndsAt || undefined,
          },
          specs:
            category === "gadget" && specs.trim() ? specs.trim() : undefined,
          description: description.trim(),
          stock: totalStockNum,
        }),
      });
      const data = await safeParseJson(res);
      if (data.success) {
        appendActivityLog(
          "Audit",
          `Created product "${name.trim()}" (৳${numericPrice}, stock: ${totalStockNum})`
        );
        setName("");
        setPrice("");
        setOldPrice("");
        setColorsText("");
        setVariantStockText("");
        setFlashSaleEnabled(false);
        setFlashSaleEndsAt("");
        handleClearAllAddImages();
        setSpecs("");
        setDescription("");
        setStock("10");
        showToast(
          `"${subCategory}" ক্যাটাগরিতে ${finalImages.length}টি ছবিসহ প্রোডাক্ট যোগ হয়েছে`
        );
        void fetchDashboardData();
      } else {
        showToast(String(data.message || "প্রোডাক্ট যোগ করা যায়নি"));
      }
    } catch (err) {
      console.error("Add product failed:", err);
      showToast("প্রোডাক্ট যোগ করতে সমস্যা হয়েছে");
    } finally {
      setCreatingProduct(false);
    }
  };

  const openEditModal = (prod: ProductItem) => {
    const normalizedSub = normalizeSubCategoryLabel(
      prod.subCategory,
      prod.category
    );
    const fallbackSizes = getDefaultSizesForSubCategory(normalizedSub);

    setEditingProduct(prod);
    setEditName(prod.name);
    setEditSubCategory(normalizedSub);
    setEditPrice(String(prod.price ?? ""));
    setEditBuyingPrice(
  prod.buyingPrice !== undefined && prod.buyingPrice !== null
    ? String(prod.buyingPrice)
    : ""
);
    setEditOldPrice(prod.oldPrice ? String(prod.oldPrice) : "");
    setEditStock(String(prod.stock ?? 10));
    setEditBadge(prod.badge || "");
    setEditSizesText(
      (prod.sizes && prod.sizes.length > 0 ? prod.sizes : fallbackSizes).join(
        ", "
      )
    );
    setEditColorsText(
      prod.colors && prod.colors.length > 0 ? prod.colors.join(", ") : ""
    );
    setEditVariantStockText(
      prod.variantStock
        ? Object.entries(prod.variantStock)
            .map(([k, v]) => `${k}:${v}`)
            .join(", ")
        : ""
    );
    setEditFlashSaleEnabled(Boolean(prod.flashSale?.enabled));
    setEditFlashSaleEndsAt(prod.flashSale?.endsAt || "");
    setEditSpecs(prod.specs || "");
    setEditImagesList(collectProductImages(prod));
    setEditImageUrlInput("");
    setEditDescription(prod.description || "");
  };

  const handleSaveProductEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission("products")) {
      showToast("আপনার Products এডিট করার পারমিশন নেই");
      return;
    }
    const mergedEditImages = [...editImagesList];
    const pendingEditUrls = editImageUrlInput
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);
    for (const u of pendingEditUrls) {
      if (!mergedEditImages.includes(u)) mergedEditImages.push(u);
    }

    if (
      !editingProduct ||
      !editName.trim() ||
      !editPrice ||
      mergedEditImages.length === 0
    )
      return;

    setSavingEdit(true);
    const parsedSizes =
      editCategory === "fashion" && isGarmentOrFootwearWithSizes(editSubCategory)
        ? parseCommaList(editSizesText)
        : [];
    const parsedColors = parseCommaList(editColorsText);
    const colorImageMap = buildColorImageMap(parsedColors, mergedEditImages);
    const nextStockNum = Math.max(0, Number(editStock) || 0);
    const nextPriceNum = Number(editPrice);
    const nextBuyingPriceNum = Math.max(0, Number(editBuyingPrice || 0));
    const nextDescriptionText = editDescription.trim();

    const payload = {
      name: editName.trim(),
      category: editCategory,
      subCategory: editSubCategory,
      price: nextPriceNum,
      oldPrice: editOldPrice ? Number(editOldPrice) : undefined,
      buyingPrice: nextBuyingPriceNum,
      description: nextDescriptionText,
      stock: nextStockNum,
      badge: editBadge.trim() || undefined,
      sizes: parsedSizes.length > 0 ? parsedSizes : [],
      colors: parsedColors.length > 0 ? parsedColors : [],
      variantStock: parseVariantStockMap(editVariantStockText, nextStockNum),
      flashSale: {
        enabled: editFlashSaleEnabled,
        discountPercent: Number(flashDiscountInput) || 15,
        endsAt: editFlashSaleEndsAt || undefined,
      },
      colorImages:
        Object.keys(colorImageMap).length > 0 ? colorImageMap : undefined,
      specs:
        editCategory === "gadget" && editSpecs.trim()
          ? editSpecs.trim()
          : undefined,
      image: mergedEditImages[0],
      images: mergedEditImages,
    };

    try {
      const res = await fetch(`/api/products/${editingProduct._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await safeParseJson(res);
      if (res.ok && data.success) {
        const updatedServerProd =
          data.product && typeof data.product === "object"
            ? (data.product as Partial<ProductItem>)
            : {};
        setProducts((prev) =>
          prev.map((item) =>
            item._id === editingProduct._id
              ? { ...item, ...payload, ...updatedServerProd }
              : item
          )
        );
        appendActivityLog(
          "Audit",
          `Updated "${editName.trim()}" (price: ৳${nextPriceNum}, stock: ${nextStockNum})`
        );
        setEditingProduct(null);
        showToast("প্রোডাক্ট, স্টক, ফ্ল্যাশ সেল ও কালার আপডেট হয়েছে");
      } else {
        showToast(String(data.message || "আপডেট করা যায়নি (API PATCH চেক করুন)"));
      }
    } catch (err) {
      console.error("Edit product failed:", err);
      showToast("প্রোডাক্ট আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickStockChange = async (prod: ProductItem, delta: number) => {
    if (!hasPermission("products")) {
      showToast("আপনার স্টক পরিবর্তনের পারমিশন নেই");
      return;
    }
    const currentStock = typeof prod.stock === "number" ? prod.stock : 10;
    const nextStock = Math.max(0, currentStock + delta);
    if (nextStock === currentStock) return;

    setStockUpdatingId(prod._id);
    try {
      const res = await fetch(`/api/products/${prod._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ stock: nextStock }),
      });
      const data = await safeParseJson(res);
      if (res.ok && data.success) {
        setProducts((prev) =>
          prev.map((item) =>
            item._id === prod._id ? { ...item, stock: nextStock } : item
          )
        );
        appendActivityLog(
          "Audit",
          `Stock changed for "${prod.name}": ${currentStock} → ${nextStock}`
        );
        showToast(`${prod.name} স্টক: ${nextStock}`);
      } else {
        showToast(String(data.message || "স্টক আপডেট হয়নি"));
      }
    } catch (err) {
      console.error("Quick stock failed:", err);
      showToast("স্টক আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setStockUpdatingId(null);
    }
  };

  const handleApplyFlashSaleToAll = async () => {
    if (!hasPermission("products")) {
      showToast("আপনার Flash Sale আপডেটের পারমিশন নেই");
      return;
    }
    const pct = Math.max(1, Math.min(75, Number(flashDiscountInput) || 15));
    if (products.length === 0) return;

    const updatedList = products.map((p) => {
      const baseOld = p.oldPrice && p.oldPrice > p.price ? p.oldPrice : p.price;
      const salePrice = Math.max(1, Math.round(baseOld * (1 - pct / 100)));
      return {
        ...p,
        oldPrice: baseOld,
        price: salePrice,
        badge: p.badge || "Flash Sale",
        flashSale: {
          enabled: true,
          discountPercent: pct,
          endsAt: deliverySettings.flashSaleEndsAt || undefined,
        },
      };
    });

    setProducts(updatedList);
    appendActivityLog(
      "Audit",
      `Applied ${pct}% Flash Sale discount across ${products.length} products`
    );
    showToast(`${pct}% ফ্ল্যাশ সেল ডিসকাউন্ট আপডেট হয়েছে`);

    await runWithConcurrency(updatedList, 4, async (item) => {
      try {
        await fetch(`/api/products/${item._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            price: item.price,
            oldPrice: item.oldPrice,
            badge: item.badge,
            flashSale: item.flashSale,
          }),
        });
      } catch {
        // ignore individual patch errors
      }
    });
  };

  const handleDeleteProduct = async (id: string) => {
    if (!hasPermission("products")) {
      showToast("আপনার প্রোডাক্ট ডিলিট করার পারমিশন নেই");
      return;
    }
    const target = products.find((p) => p._id === id);
    setDeletingProductId(id);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await safeParseJson(res);
      if (data.success) {
        setProducts((prev) => prev.filter((item) => item._id !== id));
        appendActivityLog("Audit", `Deleted product "${target?.name || id}"`);
        showToast("প্রোডাক্ট ডিলিট করা হয়েছে");
      } else {
        showToast(String(data.message || "ডিলিট করা যায়নি"));
      }
    } catch (err) {
      console.error("Delete product failed:", err);
      showToast("ডিলিট করতে সমস্যা হয়েছে");
    } finally {
      setDeletingProductId(null);
    }
  };

  const applyAutoStockForOrder = async (targetOrder: OrderItem) => {
    if (!autoDeductStock) return;
    if (deductedOrderIds.includes(targetOrder._id)) return;

    let deductedAny = false;
    const updatedProducts = [...products];

    for (const line of targetOrder.items || []) {
      const matchedIdx = updatedProducts.findIndex(
        (p) =>
          (line.productId && String(p._id) === String(line.productId)) ||
          p.name.trim().toLowerCase() === line.name.trim().toLowerCase()
      );
      if (matchedIdx === -1) continue;

      const prod = updatedProducts[matchedIdx];
      const currentStock = typeof prod.stock === "number" ? prod.stock : 10;
      const qtyToDeduct = Math.max(1, Number(line.quantity) || 1);
      const nextStock = Math.max(0, currentStock - qtyToDeduct);

      const nextVariantStock: Record<string, number> | undefined =
        prod.variantStock ? { ...prod.variantStock } : undefined;

      if (nextVariantStock) {
        const candidateKeys = [
          line.size,
          line.color,
          line.size && line.color ? `${line.size}-${line.color}` : undefined,
        ]
          .map((k) => (k || "").trim())
          .filter(Boolean);

        for (const k of candidateKeys) {
          const exactKey = Object.keys(nextVariantStock).find(
            (vk) => vk.toLowerCase() === k.toLowerCase()
          );
          if (exactKey) {
            nextVariantStock[exactKey] = Math.max(
              0,
              (Number(nextVariantStock[exactKey]) || 0) - qtyToDeduct
            );
          }
        }
      }

      try {
        const res = await fetch(`/api/products/${prod._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            stock: nextStock,
            ...(nextVariantStock ? { variantStock: nextVariantStock } : {}),
          }),
        });
        const data = await safeParseJson(res);
        if (res.ok && data.success) {
          updatedProducts[matchedIdx] = {
            ...prod,
            stock: nextStock,
            ...(nextVariantStock ? { variantStock: nextVariantStock } : {}),
          };
          deductedAny = true;
        }
      } catch (err) {
        console.error("Auto stock deduction error:", err);
      }
    }

    if (deductedAny) {
      setProducts(updatedProducts);
    }

    const nextDeducted = [...deductedOrderIds, targetOrder._id];
    setDeductedOrderIds(nextDeducted);
    try {
      localStorage.setItem(
        "fg_admin_deducted_orders",
        JSON.stringify(nextDeducted)
      );
    } catch (err) {
      console.error("Failed to save deducted order id:", err);
    }
  };

  const handleStatusChange = async (orderId: string, status: string) => {
    if (!hasPermission("orders")) {
      showToast("আপনার অর্ডার স্ট্যাটাস পরিবর্তনের পারমিশন নেই");
      return;
    }
    setUpdatingOrderId(orderId);
    const targetOrder = orders.find((o) => o._id === orderId);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      const data = await safeParseJson(res);
      if (res.ok && data.success) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, status } : o))
        );
        setSelectedOrder((prev) =>
          prev && prev._id === orderId ? { ...prev, status } : prev
        );

        if (
          targetOrder &&
          (status === "Confirmed" ||
            status === "Packed" ||
            status === "Shipped" ||
            status === "Delivered")
        ) {
          await applyAutoStockForOrder(targetOrder);
        }

        appendActivityLog(
          "Order",
          `Order #${orderId.slice(-6)} (${
            targetOrder?.customerName || "Customer"
          }) marked as "${status}"`
        );
        showToast(`অর্ডার স্ট্যাটাস "${status}" আপডেট হয়েছে`);
      } else {
        showToast(String(data.message || "স্ট্যাটাস আপডেট হয়নি"));
      }
    } catch (err) {
      console.error("Order status update failed:", err);
      showToast("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleTogglePaymentVerified = async (
    order: OrderItem,
    forceState?: boolean
  ) => {
    if (!hasPermission("orders")) {
      showToast("আপনার TrxID / পেমেন্ট ভেরিফাই করার পারমিশন নেই");
      return;
    }
    const nextVerified =
      typeof forceState === "boolean" ? forceState : !order.paymentVerified;

    try {
      const res = await fetch(`/api/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ paymentVerified: nextVerified }),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "পেমেন্ট ভেরিফিকেশন সেভ হয়নি"));
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o._id === order._id ? { ...o, paymentVerified: nextVerified } : o
        )
      );
      setSelectedOrder((prev) =>
        prev && prev._id === order._id
          ? { ...prev, paymentVerified: nextVerified }
          : prev
      );
      const pay = extractPaymentInfo(order.address);
      appendActivityLog(
        "Order",
        `Order #${order._id.slice(-6)} ${
          pay.trxId ? `(TrxID: ${pay.trxId}) ` : ""
        }payment marked ${
          nextVerified ? "Verified / Paid" : "Unverified / COD Due"
        }`
      );
      showToast(
        nextVerified
          ? "TrxID / পেমেন্ট Verified হিসেবে চিহ্নিত হয়েছে"
          : "পেমেন্ট Unverified হিসেবে চিহ্নিত"
      );
    } catch (err) {
      console.error("Payment verification update failed:", err);
      showToast("পেমেন্ট স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
    }
  };

  const handleInlineVerifyOrderTrx = async (order: OrderItem) => {
    if (!hasPermission("orders")) {
      showToast("আপনার TrxID / পেমেন্ট ভেরিফাই করার পারমিশন নেই");
      return;
    }
    const entered = (inlineTrxInputs[order._id] || "").trim();
    if (!entered) {
      showToast("চেক করার জন্য TrxID ইনপুট বক্সে লিখুন");
      return;
    }

    const pay = extractPaymentInfo(order.address);
    const expectedTrx = (pay.trxId || "").trim();

    if (expectedTrx && entered.toLowerCase() === expectedTrx.toLowerCase()) {
      setInlineTrxStatus((prev) => ({ ...prev, [order._id]: "matched" }));
      await handleTogglePaymentVerified(order, true);
    } else {
      setInlineTrxStatus((prev) => ({ ...prev, [order._id]: "not_match" }));
      showToast("TrxID Not Match! অনুগ্রহ করে আবার চেক করুন।");
    }
  };

  const handleSaveCourierTracking = async (
    order: OrderItem,
    overrideStatus?: string
  ) => {
    if (!hasPermission("courier") && !hasPermission("orders")) {
      showToast("আপনার কুরিয়ার আপডেটের পারমিশন নেই");
      return;
    }
    const draft = courierDrafts[order._id] || {
      courierName:
        order.courierName ||
        deliverySettings.defaultCourier ||
        "Steadfast Courier",
      trackingCode: order.courierTrackingCode || "",
    };
    const nextStatus =
      overrideStatus ||
      (draft.trackingCode.trim() &&
      (order.status === "Pending" ||
        order.status === "Confirmed" ||
        order.status === "Packed")
        ? "Shipped"
        : order.status);

    const payload = {
      courierName: draft.courierName.trim(),
      courierTrackingCode: draft.trackingCode.trim(),
      status: nextStatus,
    };

    setUpdatingOrderId(order._id);
    try {
      const res = await fetch(`/api/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "কুরিয়ার তথ্য সেভ করা যায়নি"));
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o._id === order._id ? { ...o, ...payload } : o))
      );
      setSelectedOrder((prev) =>
        prev && prev._id === order._id ? { ...prev, ...payload } : prev
      );
      appendActivityLog(
        "Courier",
        `Courier updated for #${order._id.slice(-6)}: ${
          payload.courierName
        } (${payload.courierTrackingCode || "no code"}) → [${nextStatus}]`
      );
      showToast("কুরিয়ার পার্সেল ও ট্র্যাকিং তথ্য আপডেট হয়েছে");
    } catch (err) {
      console.error("Courier tracking update failed:", err);
      showToast("কুরিয়ার তথ্য আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setUpdatingOrderId(null);
    }
  };

const handleCopyCourierText = (text: string, msg = "Copied") => {
    void handleCopyText(text, undefined, msg);
  };

  const handleSyncAllCourierStatus = async () => {
    setIsSyncingCourier(true);
    try {
      await fetchDashboardData();
      setLastCourierSyncAt(new Date().toLocaleTimeString());
      setCourierFeedback({
        type: "success",
        message: "Courier statuses synced.",
      });
    } catch {
      setCourierFeedback({
        type: "error",
        message: "Failed to sync courier statuses.",
      });
    } finally {
      setIsSyncingCourier(false);
    }
  };

  const handleApplyReturnedTracking = async (
    ord: OrderItem,
    code: string
  ) => {
    setCourierDrafts((prev) => ({
      ...prev,
      [ord._id]: {
        courierName:
          ord.courierName ||
          deliverySettings.defaultCourier ||
          "Steadfast Courier",
        trackingCode: code,
      },
    }));
    setPendingTrackingByOrder((prev) => {
      const next = { ...prev };
      delete next[ord._id];
      return next;
    });
    await handleSaveCourierTracking(
      { ...ord, courierTrackingCode: code },
      ord.status || "Shipped"
    );
  };

  const handleBulkBookCourier = async (
    provider: "SF" | "Pathao",
    ids: string[]
  ) => {
    setIsBulkProcessing(true);
    const results: {
      orderId?: string;
      ok: boolean;
      trackingId?: string;
      error?: string;
    }[] = [];
    for (const id of ids) {
      const target = orders.find((o) => o._id === id);
      if (!target) continue;
      try {
        await handleBookCourierParcel(target, provider);
        results.push({ orderId: id, ok: true });
      } catch (err: any) {
        results.push({
          orderId: id,
          ok: false,
          error: err?.message || "Booking failed",
        });
      }
    }
    setBulkCourierResults(results);
    setIsBulkProcessing(false);
  };

const handleBulkPrintSlips = (ids: string[]) => {
  const matched = orders.filter((o) => ids.includes(o._id));
  if (matched.length === 0) return;

  if (matched.length === 1) {
    setPrintSlipQueue([]);
    setPackingSlipOrder(matched[0]);
  } else {
    setPackingSlipOrder(null);
    setPrintSlipQueue(matched);
  }
  window.setTimeout(() => window.print(), 500);
};

  const handleBulkUpdateCourierStatus = async (
    nextStatus: string,
    ids: string[]
  ) => {
    setIsBulkProcessing(true);
    for (const id of ids) {
      await handleStatusChange(id, nextStatus);
    }
    setIsBulkProcessing(false);
  };

  const handleBookCourierParcel = async (
    order: OrderItem,
    provider: "SF" | "Pathao"
  ) => {
    if (!hasPermission("courier") && !hasPermission("orders")) {
      showToast("আপনার কুরিয়ার বুকিংয়ের পারমিশন নেই");
      return;
    }
    const courierName =
      provider === "SF" ? "Steadfast Courier" : "Pathao Courier";
    const pay = extractPaymentInfo(order.address);
    const codAmount =
      pay.codDue !== null ? pay.codDue : Number(order.totalAmount) || 0;

    setBookingOrderId(order._id);
    try {
      const bookRes = await fetch("/api/courier/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          provider,
          orderId: order._id,
          customerName: order.customerName,
          phone: order.phone,
          address: pay.cleanStreet || order.address,
          codAmount,
          note: `Order #${order._id.slice(-6)}`,
        }),
      });

      const bookData = await safeParseJson(bookRes);

      if (!bookRes.ok || !bookData.success || !bookData.trackingCode) {
        showToast(
          String(
            bookData.message || `${courierName} প্যানেলে পার্সেল বুক করা যায়নি`
          )
        );
        return;
      }

      const trackingCode = String(bookData.trackingCode).trim();
      const nextStatus = order.status === "Delivered" ? "Delivered" : "Shipped";

      setCourierDrafts((prev) => ({
        ...prev,
        [order._id]: {
          courierName,
          trackingCode,
        },
      }));

      const patchRes = await fetch(`/api/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          courierName,
          courierTrackingCode: trackingCode,
          status: nextStatus,
        }),
      });

      const patchData = await safeParseJson(patchRes);
      if (patchRes.ok && patchData.success) {
        const updatedFields = {
          courierName,
          courierTrackingCode: trackingCode,
          status: nextStatus,
        };
        setOrders((prev) =>
          prev.map((o) =>
            o._id === order._id ? { ...o, ...updatedFields } : o
          )
        );
        setSelectedOrder((prev) =>
          prev && prev._id === order._id ? { ...prev, ...updatedFields } : prev
        );
        await applyAutoStockForOrder({ ...order, ...updatedFields });
        appendActivityLog(
          "Courier",
          `Booked live ${courierName} for #${order._id.slice(
            -6
          )} — Tracking: ${updatedFields.courierTrackingCode} [${nextStatus}]`
        );
        showToast(
          `${courierName} বুকড! Tracking: ${updatedFields.courierTrackingCode}`
        );
      } else {
        showToast(
          String(
            patchData.message ||
              "কুরিয়ারে বুক হয়েছে, কিন্তু অর্ডার স্ট্যাটাস সেভ হয়নি"
          )
        );
      }
    } catch (err) {
      console.error("Courier booking error:", err);
      showToast(`${courierName} বুক করতে সমস্যা হয়েছে`);
    } finally {
      setBookingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setDeletingOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await safeParseJson(res);
      if (data.success) {
        setOrders((prev) => prev.filter((o) => o._id !== orderId));
        if (selectedOrder?._id === orderId) setSelectedOrder(null);
        appendActivityLog("Audit", `Deleted order #${orderId.slice(-6)}`);
        showToast("অর্ডার ডিলিট করা হয়েছে");
      } else {
        showToast(
          String(data.message || "অর্ডার ডিলিট হয়নি (DELETE API চেক করুন)")
        );
      }
    } catch (err) {
      console.error("Delete order failed:", err);
      showToast("অর্ডার ডিলিট করতে সমস্যা হয়েছে");
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    setDeletingSubscriberId(id);
    try {
      const res = await fetch(
        `/api/subscribers?id=${encodeURIComponent(id)}&t=${Date.now()}`,
        {
          method: "DELETE",
          cache: "no-store",
          credentials: "include",
        }
      );
      const data = await safeParseJson(res);
      if (res.ok && data.success) {
        setSubscribers((prev) => prev.filter((item) => item._id !== id));
        showToast("সাবস্ক্রাইবার ডিলিট করা হয়েছে");
      } else {
        showToast(String(data.message || "সাবস্ক্রাইবার ডিলিট করা যায়নি"));
      }
    } catch (err) {
      console.error("Delete subscriber failed:", err);
      showToast("ডিলিট করতে সমস্যা হয়েছে");
    } finally {
      setDeletingSubscriberId(null);
    }
  };

  const handleToggleMailRecipient = (email: string) => {
    setMailRecipients((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const handleSendCompanyMailToSubscribers = async (e: React.FormEvent) => {
    e.preventDefault();
    const targets =
      mailRecipients.length > 0
        ? mailRecipients
        : filteredSubscribers.map((s) => s.email);

    if (targets.length === 0) {
      showToast("অন্তত ১টি সাবস্ক্রাইবার ইমেইল সিলেক্ট করুন");
      return;
    }
    if (!mailSubject.trim() || !mailBody.trim()) {
      showToast("ইমেইলের Subject এবং Message লিখুন");
      return;
    }

    setSendingMail(true);
    const senderMail = deliverySettings.supportEmail || SUPPORT_EMAIL;

    try {
      const res = await fetch("/api/subscribers/send-mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          from: senderMail,
          recipients: targets,
          subject: mailSubject.trim(),
          message: mailBody.trim(),
        }),
      });
      const data = await safeParseJson(res);

      if (res.ok && data.success) {
        appendActivityLog(
          "Mail",
          `Sent company email from ${senderMail} to ${
            targets.length
          } subscriber(s): "${mailSubject.trim()}"`
        );
        showToast(
          `${senderMail} থেকে ${targets.length} জন সাবস্ক্রাইবারকে মেইল পাঠানো হয়েছে`
        );
        setMailSubject("");
        setMailBody("");
      } else {
        const bccList = encodeURIComponent(targets.join(","));
        const subj = encodeURIComponent(mailSubject.trim());
        const body = encodeURIComponent(
          `${mailBody.trim()}\n\n--\n${
            deliverySettings.storeName
          } (${senderMail})`
        );
        window.open(
          `mailto:${encodeURIComponent(
            senderMail
          )}?bcc=${bccList}&subject=${subj}&body=${body}`,
          "_blank"
        );
        appendActivityLog(
          "Mail",
          `Opened company mail compose (${senderMail}) for ${targets.length} subscriber(s)`
        );
        showToast(
          `কোম্পানি মেইল (${senderMail}) ওপেন করা হয়েছে (${targets.length} recipients)`
        );
      }
    } catch {
      const bccList = encodeURIComponent(targets.join(","));
      const subj = encodeURIComponent(mailSubject.trim());
      const body = encodeURIComponent(mailBody.trim());
      window.open(
        `mailto:${encodeURIComponent(
          senderMail
        )}?bcc=${bccList}&subject=${subj}&body=${body}`,
        "_blank"
      );
      showToast(`কোম্পানি মেইল (${senderMail}) ওপেন করা হয়েছে`);
    } finally {
      setSendingMail(false);
    }
  };

  const handleAddStaffAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newStaffEmail.trim().toLowerCase();
    if (!newStaffName.trim() || !cleanEmail) {
      showToast("স্টাফের নাম ও ইমেইল দিন");
      return;
    }
    if (newStaffPassword.length < 6) {
      showToast("স্টাফ লগইন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে");
      return;
    }

    const created: StaffAccountItem = {
      id: `staff-${Date.now()}`,
      name: newStaffName.trim(),
      email: cleanEmail,
      password: newStaffPassword,
      roleTitle: newStaffRoleTitle.trim() || "Store Staff",
      active: true,
      hasPassword: true,
      passwordUpdatedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      permissions: { ...EMPTY_STAFF_PERMISSIONS },
    };

    if (!staffsEndpointMissingRef.current) {
      try {
        const res = await fetch("/api/staffs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            ...created,
            password: newStaffPassword,
          }),
        });
        if (res.status === 404) {
          staffsEndpointMissingRef.current = true;
        } else {
          const data = await safeParseJson(res);
          if (!res.ok || !data.success) {
            showToast(String(data.message || "স্টাফ অ্যাকাউন্ট তৈরি করা যায়নি"));
            return;
          }
          if (Array.isArray(data.staffs) && data.staffs.length > 0) {
            const syncedList = (data.staffs as StaffAccountItem[]).map((s) =>
              s.email.toLowerCase() === cleanEmail
                ? {
                    ...s,
                    password: newStaffPassword,
                    permissions: {
                      ...EMPTY_STAFF_PERMISSIONS,
                      ...(s.permissions || {}),
                    },
                  }
                : {
                    ...s,
                    permissions: {
                      ...EMPTY_STAFF_PERMISSIONS,
                      ...(s.permissions || {}),
                    },
                  }
            );
            setStaffAccounts(syncedList);
            syncStaffAccountsStorageAndBroadcast(syncedList);
            appendActivityLog(
              "Audit",
              `Added staff member "${created.name}" (${created.email}) with login password`
            );
            setNewStaffName("");
            setNewStaffEmail("");
            setNewStaffPassword("");
            showToast(`নতুন স্টাফ "${created.name}" ও পাসওয়ার্ড সেট হয়েছে`);
            return;
          }
        }
      } catch {
        // fallback to local list below
      }
    }

    setStaffAccounts((prev) => {
      const nextList = [
        created,
        ...prev.filter((s) => s.email.toLowerCase() !== cleanEmail),
      ];
      syncStaffAccountsStorageAndBroadcast(nextList);
      return nextList;
    });

    appendActivityLog(
      "Audit",
      `Added staff member "${created.name}" (${created.email}) with login password`
    );
    setNewStaffName("");
    setNewStaffEmail("");
    setNewStaffPassword("");
    showToast(`নতুন স্টাফ "${created.name}" ও পাসওয়ার্ড সেট হয়েছে`);
  };

  const handleChangeStaffPassword = async (staffId: string) => {
    const nextPass = (staffPasswordDrafts[staffId] || "").trim();
    const target = staffAccounts.find((s) => s.id === staffId);
    if (!target) return;

    if (nextPass.length < 6) {
      showToast("নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে");
      return;
    }

    setUpdatingStaffPasswordId(staffId);
    try {
      let updatedFromApi = false;
      if (!staffsEndpointMissingRef.current) {
        const res = await fetch("/api/staffs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            id: staffId,
            email: target.email,
            password: nextPass,
          }),
        });
        if (res.status === 404) {
          staffsEndpointMissingRef.current = true;
        } else {
          const data = await safeParseJson(res);
          if (!res.ok || !data.success) {
            showToast(String(data.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি"));
            return;
          }
          if (Array.isArray(data.staffs) && data.staffs.length > 0) {
            const synced = (data.staffs as StaffAccountItem[]).map((st) =>
              st.id === staffId ||
              st.email.toLowerCase() === target.email.toLowerCase()
                ? {
                    ...st,
                    password: nextPass,
                    hasPassword: true,
                    passwordUpdatedAt: new Date().toISOString(),
                  }
                : st
            );
            setStaffAccounts(synced);
            syncStaffAccountsStorageAndBroadcast(synced);
            updatedFromApi = true;
          }
        }
      }

      if (!updatedFromApi) {
        setStaffAccounts((prev) => {
          const nextList = prev.map((st) =>
            st.id === staffId ||
            st.email.toLowerCase() === target.email.toLowerCase()
              ? {
                  ...st,
                  password: nextPass,
                  hasPassword: true,
                  passwordUpdatedAt: new Date().toISOString(),
                }
              : st
          );
          syncStaffAccountsStorageAndBroadcast(nextList);
          return nextList;
        });
      }

      setStaffPasswordDrafts((prev) => ({ ...prev, [staffId]: "" }));
      appendActivityLog(
        "Audit",
        `Updated login password for staff "${target.name}" (${target.email})`
      );
      showToast(`${target.name}-এর পাসওয়ার্ড পরিবর্তন হয়েছে`);
    } catch {
      showToast("পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে");
    } finally {
      setUpdatingStaffPasswordId(null);
    }
  };

const handleToggleStaffPermission = async (
    staffId: string,
    permKey: StaffPermissionKey
  ) => {
    let changedLabel = "";
    let updatedStaffRecord: StaffAccountItem | null = null;
    let nextList: StaffAccountItem[] = staffAccounts;

    setStaffAccounts((prev) => {
      const mapped = prev.map((st) => {
        const matchesStaff =
          String(st.id) === String(staffId) ||
          String((st as StaffAccountItem & { _id?: string })._id || "") ===
            String(staffId);
        if (!matchesStaff) return st;

        const nextVal = !Boolean(st.permissions?.[permKey]);
        changedLabel = `${st.name}: ${permKey.toUpperCase()} access ${
          nextVal ? "GRANTED" : "REVOKED"
        }`;

        const nextStaff: StaffAccountItem = {
          ...st,
          permissions: {
            ...EMPTY_STAFF_PERMISSIONS,
            ...(st.permissions || {}),
            [permKey]: nextVal,
          },
        };
        updatedStaffRecord = nextStaff;
        return nextStaff;
      });

      nextList = mapped;
      return mapped;
    });

    const recordAfterToggle = updatedStaffRecord as StaffAccountItem | null;
    if (!recordAfterToggle) return;

    syncStaffAccountsStorageAndBroadcast(nextList);

    if (!staffsEndpointMissingRef.current) {
      try {
        const res = await fetch("/api/staffs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            id: recordAfterToggle.id,
            email: recordAfterToggle.email,
            active: recordAfterToggle.active,
            permissions: recordAfterToggle.permissions,
          }),
        });

        if (res.status === 404) {
          staffsEndpointMissingRef.current = true;
        } else {
          const data = await safeParseJson(res);
          if (res.ok && data?.success && Array.isArray(data.staffs)) {
            setStaffAccounts((currentState) => {
              const synced = (data.staffs as StaffAccountItem[]).map((srv) => {
                const currentMatch = currentState.find(
                  (p) =>
                    String(p.id) === String(srv.id) ||
                    p.email.toLowerCase() === srv.email.toLowerCase()
                );

                // যদি টগল করা স্টাফের পারমিশন সার্ভারে এখনো পুরোনো থাকে, তবে লোকাল টগল ধরে রাখুন
                const isToggledStaff =
                  String(srv.id) === String(recordAfterToggle.id) ||
                  srv.email.toLowerCase() ===
                    recordAfterToggle.email.toLowerCase();

                const mergedPermissions: Record<StaffPermissionKey, boolean> = {
                  ...EMPTY_STAFF_PERMISSIONS,
                  ...(srv.permissions || {}),
                  ...(isToggledStaff ? recordAfterToggle.permissions : {}),
                };

                return {
                  ...srv,
                  password: srv.password || currentMatch?.password,
                  permissions: mergedPermissions,
                };
              });

              // সার্ভার লিস্টে নতুন স্টাফ না থাকলে বর্তমান স্টেট ধরে রাখুন
              const finalList =
                synced.length > 0 ? synced : currentState;
              syncStaffAccountsStorageAndBroadcast(finalList);
              return finalList;
            });
          }
        }
      } catch {
        // keep optimistic local state if offline
      }
    }

    if (changedLabel) {
      appendActivityLog("Audit", `Staff permission updated — ${changedLabel}`);
      showToast(changedLabel);
    }
  };

  const handleSaveStaffPermissions = async (staffId: string) => {
    const target = staffAccounts.find(
      (s) =>
        String(s.id) === String(staffId) ||
        String((s as StaffAccountItem & { _id?: string })._id || "") ===
          String(staffId)
    );
    if (!target) return;

    const normalizedPermissions: Record<StaffPermissionKey, boolean> = {
      ...EMPTY_STAFF_PERMISSIONS,
      ...(target.permissions || {}),
    };

    let nextList: StaffAccountItem[] = staffAccounts;
    setStaffAccounts((prev) => {
      const mapped = prev.map((st) =>
        String(st.id) === String(target.id)
          ? { ...st, permissions: normalizedPermissions }
          : st
      );
      nextList = mapped;
      return mapped;
    });

    syncStaffAccountsStorageAndBroadcast(nextList);

    try {
      setSavingStaffPermId(target.id);

      if (!staffsEndpointMissingRef.current) {
        const res = await fetch("/api/staffs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            id: target.id,
            email: target.email,
            active: target.active,
            permissions: normalizedPermissions,
          }),
        });

        if (res.status === 404) {
          staffsEndpointMissingRef.current = true;
        } else {
          const data = await safeParseJson(res);
          if (!res.ok || !data?.success) {
            showToast(
              String(data?.message || "পারমিশন সার্ভারে সেভ করা যায়নি")
            );
            return;
          }
          if (Array.isArray(data.staffs) && data.staffs.length > 0) {
            setStaffAccounts((currentState) => {
              const synced = (data.staffs as StaffAccountItem[]).map((srv) => {
                const currentMatch = currentState.find(
                  (p) =>
                    String(p.id) === String(srv.id) ||
                    p.email.toLowerCase() === srv.email.toLowerCase()
                );
                const isSavedStaff =
                  String(srv.id) === String(target.id) ||
                  srv.email.toLowerCase() === target.email.toLowerCase();

                return {
                  ...srv,
                  password: srv.password || currentMatch?.password,
                  permissions: {
                    ...EMPTY_STAFF_PERMISSIONS,
                    ...(srv.permissions || {}),
                    ...(isSavedStaff ? normalizedPermissions : {}),
                  },
                };
              });
              syncStaffAccountsStorageAndBroadcast(synced);
              return synced;
            });
          }
        }
      }

      const enabledSections = STAFF_PERMISSION_LABELS.filter(
        (p) => normalizedPermissions[p.key]
      ).map((p) => p.label);

      appendActivityLog(
        "Audit",
        `Saved permissions for "${target.name}" (${target.email}): ${
          enabledSections.length > 0 ? enabledSections.join(", ") : "None"
        }`
      );
      showToast(
        `${target.name}-এর পারমিশন ডাটাবেজ ও লোকাল স্টোরেজে সেভ হয়েছে`
      );
    } catch {
      showToast("পারমিশন সেভ করতে সমস্যা হয়েছে");
    } finally {
      setSavingStaffPermId(null);
    }
  };
  const handleToggleStaffActive = async (staffId: string) => {
    let updatedStaffRecord: StaffAccountItem | null = null;
    const nextList = staffAccounts.map((st) => {
      if (st.id !== staffId) return st;
      const nextStaff = { ...st, active: !st.active };
      updatedStaffRecord = nextStaff;
      return nextStaff;
    });
    setStaffAccounts(nextList);
    syncStaffAccountsStorageAndBroadcast(nextList);

    if (updatedStaffRecord && !staffsEndpointMissingRef.current) {
      try {
        const res = await fetch("/api/staffs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            id: (updatedStaffRecord as StaffAccountItem).id,
            email: (updatedStaffRecord as StaffAccountItem).email,
            active: (updatedStaffRecord as StaffAccountItem).active,
          }),
        });
        if (res.status === 404) {
          staffsEndpointMissingRef.current = true;
        } else {
          const data = await safeParseJson(res);
          if (res.ok && data.success && Array.isArray(data.staffs)) {
            const synced = (data.staffs as StaffAccountItem[]).map((srv) => {
              const localMatch = nextList.find(
                (p) => p.email.toLowerCase() === srv.email.toLowerCase()
              );
              return {
                ...srv,
                password: srv.password || localMatch?.password,
                permissions: {
                  ...EMPTY_STAFF_PERMISSIONS,
                  ...(srv.permissions || {}),
                },
              };
            });
            setStaffAccounts(synced);
            syncStaffAccountsStorageAndBroadcast(synced);
          }
        }
      } catch {
        // ignore
      }
    }

    const target = nextList.find((s) => s.id === staffId);
    if (target) {
      appendActivityLog(
        "Audit",
        `Staff "${target.name}" status set to ${
          target.active ? "Active" : "Suspended"
        }`
      );
      showToast(
        `${target.name} এখন ${target.active ? "Active" : "Suspended"}`
      );
    }
  };

  const handleDeleteLocalUser = async (user: LoggedInUserRecord) => {
    try {
      if (!user.isLocalOnly && user.id) {
        await fetch(`/api/users?id=${encodeURIComponent(user.id)}`, {
          method: "DELETE",
          credentials: "include",
        });
      }
      const rawRegistered = localStorage.getItem(REGISTERED_ACCOUNTS_KEY);
      if (rawRegistered) {
        const parsed = JSON.parse(rawRegistered);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(
            (acc: Record<string, unknown>) =>
              String(acc?.email || "").toLowerCase() !== user.email.toLowerCase()
          );
          localStorage.setItem(
            REGISTERED_ACCOUNTS_KEY,
            JSON.stringify(filtered)
          );
        }
      }
      const rawCurrent = localStorage.getItem(CUSTOMER_PROFILE_KEY);
      if (rawCurrent) {
        const cur = JSON.parse(rawCurrent);
        if (
          String(cur?.email || "").toLowerCase() === user.email.toLowerCase()
        ) {
          localStorage.removeItem(CUSTOMER_PROFILE_KEY);
        }
      }
      setLoggedInUsers((prev) => prev.filter((u) => u.email !== user.email));
      if (selectedUserActivity?.email === user.email) {
        setSelectedUserActivity(null);
      }
      showToast(`${user.email} ইউজার তথ্য মুছে ফেলা হয়েছে`);
    } catch {
      showToast("ইউজার তথ্য মুছতে সমস্যা হয়েছে");
    }
  };

  const handleModerateReview = async (
    id: string,
    nextStatus: "approved" | "rejected"
  ) => {
    if (!hasPermission("reviews")) {
      showToast("আপনার Reviews মডারেট করার পারমিশন নেই");
      return;
    }
    const target = reviews.find((r) => r.id === id);

    try {
      const res = await fetch("/api/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await safeParseJson(res);

      if (res.ok && data.success) {
        setReviews((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
        );
        if (target) {
          persistReviewStatusToLocalStorage(target, nextStatus);
        }
        appendActivityLog(
          "Review",
          `Review by ${target?.name || id} marked as "${nextStatus}"`
        );
        showToast(
          nextStatus === "approved"
            ? "রিভিউ Approved (Live) হয়েছে"
            : "রিভিউ Rejected হয়েছে"
        );
        await loadLocalReviews();
      } else {
        showToast(String(data.message || "রিভিউ স্ট্যাটাস আপডেট করা যায়নি"));
      }
    } catch (err) {
      console.error("Failed to moderate review:", err);
      showToast("রিভিউ আপডেট করতে সমস্যা হয়েছে");
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!hasPermission("reviews")) {
      showToast("আপনার Reviews ডিলিট করার পারমিশন নেই");
      return;
    }
    try {
      const res = await fetch(
        `/api/reviews?id=${encodeURIComponent(id)}&t=${Date.now()}`,
        {
          method: "DELETE",
          cache: "no-store",
          credentials: "include",
        }
      );
      const data = await safeParseJson(res);

      if (res.ok && data.success) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        appendActivityLog("Audit", `Deleted review #${id}`);
        showToast("রিভিউ মুছে ফেলা হয়েছে");
        await loadLocalReviews();
      } else {
        showToast(String(data.message || "রিভিউ ডিলিট করা যায়নি"));
      }
    } catch (err) {
      console.error("Failed to delete review:", err);
      showToast("রিভিউ ডিলিট করতে সমস্যা হয়েছে");
    }
  };

  const handleCopyText = async (
    text: string,
    idKey?: string,
    label = "কপি করা হয়েছে"
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      if (idKey) {
        setCopiedId(idKey);
        window.setTimeout(() => setCopiedId(null), 1800);
      }
      showToast(label);
    } catch {
      showToast("কপি করা যায়নি");
    }
  };

  const handleCopyOrderSummary = (ord: OrderItem) => {
    const pay = extractPaymentInfo(ord.address);
    const itemsText = ord.items
      ?.map((i) => {
        const meta = [i.size, i.color].filter(Boolean).join(", ");
        return `- ${i.name}${meta ? ` (${meta})` : ""} ×${i.quantity} (৳${
          i.price * i.quantity
        })`;
      })
      .join("\n");
    const summary = [
      `Store: ${deliverySettings.storeName || BRAND_NAME}`,
      `Order ID: ${ord._id}`,
      `Status: ${ord.status || "Pending"}`,
      `Payment: ${pay.method}${pay.trxId ? ` (TrxID: ${pay.trxId})` : ""} (${
        ord.paymentVerified ? "Verified / Paid" : "COD Due"
      })`,
      ord.courierTrackingCode
        ? `Courier: ${ord.courierName || "Courier"} (${ord.courierTrackingCode})`
        : "",
      `Customer: ${ord.customerName}`,
      `Phone: ${ord.phone}`,
      `Address: ${ord.address}`,
      `Items:\n${itemsText}`,
      `Total: ৳${Number(ord.totalAmount).toLocaleString()}`,
    ]
      .filter(Boolean)
      .join("\n");
    handleCopyText(summary, `sum-${ord._id}`, "অর্ডার সামারি কপি করা হয়েছে");
  };

  const handleSaveDeliverySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: DeliverySettings = {
      ...deliverySettings,
      insideMymensinghCharge: Math.max(
        0,
        Number(deliverySettings.insideMymensinghCharge) || 0
      ),
      outsideMymensinghCharge: Math.max(
        0,
        Number(deliverySettings.outsideMymensinghCharge) || 0
      ),
      freeDeliveryThreshold: Math.max(
        0,
        Number(deliverySettings.freeDeliveryThreshold) || 0
      ),
      minOrderAmount: Math.max(0, Number(deliverySettings.minOrderAmount) || 0),
      bkashNumber:
        deliverySettings.bkashNumber.trim() ||
        DEFAULT_DELIVERY_SETTINGS.bkashNumber,
      nagadNumber:
        deliverySettings.nagadNumber.trim() ||
        DEFAULT_DELIVERY_SETTINGS.nagadNumber,
      rocketNumber:
        deliverySettings.rocketNumber.trim() ||
        DEFAULT_DELIVERY_SETTINGS.rocketNumber,
      flashSaleDiscountPercent: Math.max(
        1,
        Math.min(80, Number(deliverySettings.flashSaleDiscountPercent) || 15)
      ),
      flashSaleEndsAt: deliverySettings.flashSaleEndsAt || "",
      storeName: deliverySettings.storeName.trim() || BRAND_NAME,
      supportEmail: deliverySettings.supportEmail.trim() || SUPPORT_EMAIL,
      heroAnnouncement: (deliverySettings.heroAnnouncement || "").trim(),
      storefrontThemePreset:
        deliverySettings.storefrontThemePreset || "maveron-obsidian",
    };
    setFlashDiscountInput(String(cleaned.flashSaleDiscountPercent));
    appendActivityLog(
      "Audit",
      `Saved & synced store settings (৳${cleaned.insideMymensinghCharge}/৳${cleaned.outsideMymensinghCharge}, theme: ${cleaned.storefrontThemePreset})`
    );
    await broadcastStorefrontSync(cleaned, coupons, true);
  };

  const getStartOfTodayMs = () => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now.getTime();
  };

  const isToday = (val?: string | Date) => {
    if (!val) return false;
    const d = new Date(val);
    const ts = d.getTime();
    return !Number.isNaN(ts) && ts >= getStartOfTodayMs();
  };

  const resolveOrderCod = (ord: any) => {
    const pay = extractPaymentInfo(ord.address);
    if (typeof pay?.codDue === "number" && !Number.isNaN(pay.codDue)) {
      return pay.codDue;
    }
    return Number(ord.totalAmount) || 0;
  };

  const todayPendingCount = orders.filter(
    (o: any) => (o.status || "Pending") === "Pending" && isToday(o.createdAt)
  ).length;

  const bookedTodayCount = orders.filter(
    (o: any) =>
      (o.courierStatus === "Booked" ||
        o.status === "Booked" ||
        Boolean(o.courierTrackingCode)) &&
      isToday(o.courierBookedAt || o.updatedAt || o.createdAt)
  ).length;

  const inTransitCodTotal = orders
    .filter((o: any) => {
      const st = o.courierStatus || o.status;
      return st === "In Transit" || st === "Shipped" || st === "Picked Up";
    })
    .reduce((sum: number, o: any) => sum + resolveOrderCod(o), 0);

  const deliveredTodayCount = orders.filter(
    (o: any) =>
      (o.status === "Delivered" || o.courierStatus === "Delivered") &&
      isToday(o.deliveredAt || o.updatedAt || o.createdAt)
  ).length;

  const statusTabs = [
    "All",
    "Pending",
    "Booked",
    "In Transit",
    "Delivered",
    "Returned",
    "Cancelled",
  ];

 

 

  const getCustomerHistory = (phone?: string) => {
    const cleanPhone = String(phone || "").replace(/\D/g, "");
    if (!cleanPhone || !Array.isArray(orders)) return null;
    const matching = orders.filter(
      (o: any) => String(o.phone || "").replace(/\D/g, "") === cleanPhone
    );
    if (!matching.length) return null;
    const total = matching.length;
    const delivered = matching.filter(
      (o: any) => o.status === "Delivered" || o.courierStatus === "Delivered"
    ).length;
    const returned = matching.filter(
      (o: any) => o.status === "Returned" || o.courierStatus === "Returned"
    ).length;
    const deliveryRate = ((delivered / total) * 100).toFixed(0);
    const returnRate = ((returned / total) * 100).toFixed(0);
    return { total, delivered, returned, deliveryRate, returnRate };
  };
  
  const effectiveOrderQuery = (orderSearch || globalSearch).trim().toLowerCase();
  const effectiveProductQuery = (productSearch || globalSearch)
    .trim()
    .toLowerCase();

  const filteredCoupons = useMemo(() => {
    const q = (couponSearch || globalSearch).trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q)
    );
  }, [coupons, couponSearch, globalSearch]);

  const trxMatchedOrders = useMemo(() => {
    const q = trxLookupInput.trim().toLowerCase();
    if (!q) return [];
    return orders.filter((ord) => {
      const pay = extractPaymentInfo(ord.address);
      return (
        (pay.trxId && pay.trxId.toLowerCase().includes(q)) ||
        (ord.address || "").toLowerCase().includes(q) ||
        (pay.senderNumber && pay.senderNumber.includes(q))
      );
    });
  }, [orders, trxLookupInput]);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const matchesStatus =
        statusFilter === "All" ||
        (ord.status || "Pending").toLowerCase() === statusFilter.toLowerCase();
      const matchesQuery =
        !effectiveOrderQuery ||
        ord._id.toLowerCase().includes(effectiveOrderQuery) ||
        ord.customerName.toLowerCase().includes(effectiveOrderQuery) ||
        ord.phone.toLowerCase().includes(effectiveOrderQuery) ||
        (ord.address || "").toLowerCase().includes(effectiveOrderQuery) ||
        (ord.courierTrackingCode || "")
          .toLowerCase()
          .includes(effectiveOrderQuery);
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, effectiveOrderQuery]);

  const courierOrders = useMemo(() => {
    const q = (courierSearch || globalSearch).trim().toLowerCase();
    return orders.filter((ord) => {
      const partner = (ord.courierName || "").toLowerCase();
      const matchesPartner =
        courierPartnerFilter === "All" ||
        (courierPartnerFilter === "Unassigned" && !ord.courierTrackingCode) ||
        partner.includes(courierPartnerFilter.toLowerCase());
      const matchesQuery =
        !q ||
        ord._id.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.phone.toLowerCase().includes(q) ||
        (ord.courierTrackingCode || "").toLowerCase().includes(q) ||
        (ord.courierName || "").toLowerCase().includes(q);
      return matchesPartner && matchesQuery;
    });
  }, [orders, courierSearch, globalSearch, courierPartnerFilter]);

 
  const filteredCourierOrders = courierOrders.filter((ord: any) => {
    const effectiveStatus = ord.courierStatus || ord.status || "Pending";
    if (courierStatusTab !== "All") {
      if (courierStatusTab === "In Transit") {
        if (effectiveStatus !== "In Transit" && effectiveStatus !== "Shipped") {
          return false;
        }
      } else if (effectiveStatus !== courierStatusTab) {
        return false;
      }
    }
    return true;
  });
   const allVisibleSelected =
    filteredCourierOrders.length > 0 &&
    filteredCourierOrders.every((o: any) => selectedCourierIds.includes(o._id));

  const toggleSelectOrder = (id: string) => {
    setSelectedCourierIds((prev: string[]) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredCourierOrders.map((o: any) => o._id));
      setSelectedCourierIds((prev: string[]) =>
        prev.filter((id) => !visibleSet.has(id))
      );
    } else {
      const merged = new Set([
        ...selectedCourierIds,
        ...filteredCourierOrders.map((o: any) => o._id),
      ]);
      setSelectedCourierIds(Array.from(merged));
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const normalizedSub = normalizeSubCategoryLabel(
        p.subCategory,
        p.category
      );
      const matchesCat =
        productCatFilter === "all" || normalizedSub === productCatFilter;
      const matchesQuery =
        !effectiveProductQuery ||
        p.name.toLowerCase().includes(effectiveProductQuery) ||
        normalizedSub.toLowerCase().includes(effectiveProductQuery) ||
        (p.colors || []).some((c) =>
          c.toLowerCase().includes(effectiveProductQuery)
        );
      return matchesCat && matchesQuery;
    });
  }, [products, productCatFilter, effectiveProductQuery]);

  const filteredSubscribers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => s.email.toLowerCase().includes(q));
  }, [subscribers, globalSearch]);

  const filteredReviews = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.comment.toLowerCase().includes(q)
    );
  }, [reviews, globalSearch]);

  const filteredLoggedInUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return loggedInUsers;
    return loggedInUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.provider.toLowerCase().includes(q) ||
        (u.district || "").toLowerCase().includes(q)
    );
  }, [loggedInUsers, globalSearch]);

  const selectedUserActivityDetails = useMemo(() => {
    if (!selectedUserActivity) return null;
    const uName = selectedUserActivity.name.trim().toLowerCase();
    const uEmail = selectedUserActivity.email.trim().toLowerCase();

    const matchedOrders = orders.filter(
      (o) =>
        o.customerName.trim().toLowerCase() === uName ||
        (o.address || "").toLowerCase().includes(uEmail)
    );
    const matchedReviews = reviews.filter(
      (r) => r.name.trim().toLowerCase() === uName
    );
    const matchedTimeline = activityLogs.filter(
      (a) =>
        a.actor.toLowerCase().includes(uEmail) ||
        a.actor.toLowerCase().includes(uName) ||
        a.detail.toLowerCase().includes(uEmail)
    );
    const totalSpent = matchedOrders
      .filter((o) => o.status !== "Cancelled" && o.status !== "Returned")
      .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);

    return {
      matchedOrders,
      matchedReviews,
      matchedTimeline,
      totalSpent,
    };
  }, [selectedUserActivity, orders, reviews, activityLogs]);

  const filteredActivityLogs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return activityLogs.filter((item) => {
      const matchesType =
        activityFilter === "All" || item.type === activityFilter;
      const matchesQuery =
        !q ||
        item.actor.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [activityLogs, activityFilter, globalSearch]);

  const staffOnlyLogs = useMemo(() => {
    return activityLogs.filter((item) => {
      const isStaffOrAdmin = item.role === "admin" || item.role === "staff";
      if (!isStaffOrAdmin) return false;
      if (staffActivityFilter === "All") return true;
      return item.actor
        .toLowerCase()
        .includes(staffActivityFilter.toLowerCase());
    });
  }, [activityLogs, staffActivityFilter]);

  const salesReport = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.status !== "Cancelled" && o.status !== "Returned"
    );

    const sumOrders = (list: OrderItem[]) =>
      list.reduce((acc, item) => acc + (Number(item.totalAmount) || 0), 0);

    const countUnits = (list: OrderItem[]) =>
      list.reduce(
        (sum, ord) =>
          sum +
          (ord.items || []).reduce(
            (lineSum, line) => lineSum + (Number(line.quantity) || 1),
            0
          ),
        0
      );

    const allTimeRevenue = sumOrders(activeOrders);

    if (!currentDate) {
      return {
        dailyRevenue: 0,
        dailyCount: 0,
        dailyUnits: 0,
        monthlyRevenue: 0,
        monthlyCount: 0,
        monthlyUnits: 0,
        yearlyRevenue: 0,
        yearlyCount: 0,
        yearlyUnits: 0,
        allTimeRevenue,
        periodOrders: [] as OrderItem[],
        periodRevenue: 0,
        periodUnits: 0,
        avgOrderValue: 0,
        productPerformance: [] as {
          key: string;
          name: string;
          category: string;
          image?: string;
          unitsSold: number;
          orderCount: number;
          revenue: number;
          stock: number;
        }[],
      };
    }

    const dailyOrders = activeOrders.filter((o) =>
      isSameLocalDay(parseOrderDate(o.createdAt), currentDate)
    );
    const monthlyOrders = activeOrders.filter((o) =>
      isSameLocalMonth(parseOrderDate(o.createdAt), currentDate)
    );
    const yearlyOrders = activeOrders.filter((o) =>
      isSameLocalYear(parseOrderDate(o.createdAt), currentDate)
    );

    const dailyRevenue = sumOrders(dailyOrders);
    const monthlyRevenue = sumOrders(monthlyOrders);
    const yearlyRevenue = sumOrders(yearlyOrders);

    const periodOrders =
      salesPeriodTab === "daily"
        ? dailyOrders
        : salesPeriodTab === "monthly"
        ? monthlyOrders
        : yearlyOrders;

    const periodRevenue =
      salesPeriodTab === "daily"
        ? dailyRevenue
        : salesPeriodTab === "monthly"
        ? monthlyRevenue
        : yearlyRevenue;

    const periodUnits = countUnits(periodOrders);
    const avgOrderValue =
      periodOrders.length > 0
        ? Math.round(periodRevenue / periodOrders.length)
        : 0;

    const perfMap = new Map<
      string,
      {
        key: string;
        name: string;
        category: string;
        image?: string;
        unitsSold: number;
        orderCount: number;
        revenue: number;
        stock: number;
      }
    >();

    for (const prod of products) {
      const k = prod.name.trim().toLowerCase();
      perfMap.set(k, {
        key: prod._id,
        name: prod.name,
        category: normalizeSubCategoryLabel(prod.subCategory, prod.category),
        image: prod.image,
        unitsSold: 0,
        orderCount: 0,
        revenue: 0,
        stock: typeof prod.stock === "number" ? prod.stock : 0,
      });
    }

    for (const ord of periodOrders) {
      const seenInOrder = new Set<string>();
      for (const line of ord.items || []) {
        const cleanName = (line.name || "Unnamed Product").trim();
        const k = cleanName.toLowerCase();
        const qty = Math.max(1, Number(line.quantity) || 1);
        const lineRev = (Number(line.price) || 0) * qty;
        const existing = perfMap.get(k);
        if (existing) {
          existing.unitsSold += qty;
          existing.revenue += lineRev;
          if (!seenInOrder.has(k)) {
            existing.orderCount += 1;
            seenInOrder.add(k);
          }
          if (!existing.image && line.image) existing.image = line.image;
        } else {
          perfMap.set(k, {
            key: line.productId || k,
            name: cleanName,
            category: "Catalog Item",
            image: line.image,
            unitsSold: qty,
            orderCount: 1,
            revenue: lineRev,
            stock: 0,
          });
          seenInOrder.add(k);
        }
      }
    }

    const productPerformance = Array.from(perfMap.values());

    return {
      dailyRevenue,
      dailyCount: dailyOrders.length,
      dailyUnits: countUnits(dailyOrders),
      monthlyRevenue,
      monthlyCount: monthlyOrders.length,
      monthlyUnits: countUnits(monthlyOrders),
      yearlyRevenue,
      yearlyCount: yearlyOrders.length,
      yearlyUnits: countUnits(yearlyOrders),
      allTimeRevenue,
      periodOrders,
      periodRevenue,
      periodUnits,
      avgOrderValue,
      productPerformance,
    };
  }, [orders, products, salesPeriodTab, currentDate]);

  const sortedSalesProducts = useMemo(() => {
    const q = salesProductSearch.trim().toLowerCase();
    const list = salesReport.productPerformance.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      if (salesProductSort === "low") {
        return a.unitsSold - b.unitsSold || a.revenue - b.revenue;
      }
      if (salesProductSort === "revenue") {
        return b.revenue - a.revenue || b.unitsSold - a.unitsSold;
      }
      return b.unitsSold - a.unitsSold || b.revenue - a.revenue;
    });
  }, [salesReport.productPerformance, salesProductSearch, salesProductSort]);

  const customersList = useMemo<CustomerProfileSummary[]>(() => {
    const map = new Map<string, CustomerProfileSummary>();

    for (const ord of orders) {
      const key = (ord.phone || ord.customerName || "unknown").trim();
      const existing = map.get(key);
      const amt =
        ord.status === "Cancelled" || ord.status === "Returned"
          ? 0
          : Number(ord.totalAmount) || 0;
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += amt;
        existing.orders.push(ord);
        if (!existing.address && ord.address) existing.address = ord.address;
      } else {
        map.set(key, {
          phone: ord.phone,
          name: ord.customerName,
          address: ord.address,
          orderCount: 1,
          totalSpent: amt,
          orders: [ord],
        });
      }
    }

    return Array.from(map.values()).filter((c) => {
      if (!effectiveOrderQuery) return true;
      return (
        c.name.toLowerCase().includes(effectiveOrderQuery) ||
        c.phone.toLowerCase().includes(effectiveOrderQuery) ||
        c.address.toLowerCase().includes(effectiveOrderQuery)
      );
    });
  }, [orders, effectiveOrderQuery]);

  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerPhone) return null;
    return (
      customersList.find((c) => c.phone === selectedCustomerPhone) || null
    );
  }, [customersList, selectedCustomerPhone]);

  const stats = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.status !== "Cancelled" && o.status !== "Returned"
    );
    const revenue = activeOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0
    );
    const pendingCount = orders.filter(
      (o) => (o.status || "Pending") === "Pending"
    ).length;
    const deliveredCount = orders.filter(
      (o) => o.status === "Delivered"
    ).length;
    const dispatchedCount = orders.filter((o) =>
      Boolean(o.courierTrackingCode)
    ).length;
    const lowStockCount = products.filter(
      (p) => typeof p.stock === "number" && p.stock <= 3
    ).length;
    const activeCouponsCount = coupons.filter((c) => c.active).length;

    const categoryCounts = STORE_SUBCATEGORIES.map((label) => {
      const count = products.filter(
        (p) => normalizeSubCategoryLabel(p.subCategory, p.category) === label
      ).length;
      return { label, count };
    });

    const recentSeries = [...activeOrders]
      .slice(0, 7)
      .reverse()
      .map((o, i) => ({
        label: `#${i + 1}`,
        amount: Number(o.totalAmount) || 0,
      }));

    return {
      revenue,
      pendingCount,
      deliveredCount,
      dispatchedCount,
      lowStockCount,
      activeCouponsCount,
      categoryCounts,
      recentSeries,
    };
  }, [orders, products, coupons]);

  const maxChartAmount = useMemo(() => {
    const maxVal = Math.max(
      ...stats.recentSeries.map((item) => item.amount),
      100
    );
    return maxVal;
  }, [stats.recentSeries]);

  const previewAddImages = getFinalAddImages();

  if (!authChecked) {
    return (
      <div
        style={rootStyle}
        className={`min-h-screen flex items-center justify-center p-4 ${ui.pageBg}`}
      >
        <div
          className={`flex items-center gap-2.5 text-xs sm:text-sm font-medium ${ui.textMuted}`}
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          <span>Loading {BRAND_NAME} Admin...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        style={rootStyle}
        className={`min-h-screen flex items-center justify-center p-4 relative overflow-hidden ${ui.pageBg}`}
      >
        <form
          onSubmit={handleLogin}
          className={`relative z-10 border p-6 sm:p-8 rounded-3xl shadow-lg w-full max-w-md space-y-5 ${ui.cardBg}`}
        >
          <div
            className={`flex items-center justify-between gap-3 border-b pb-4 ${ui.divider}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={LOGO_SRC}
                alt={BRAND_NAME}
                className={`w-11 h-11 rounded-2xl object-contain p-1.5 border shrink-0 ${ui.mutedInputBg}`}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${ui.textMuted}`}
                >
                  {BRAND_TAGLINE}
                </p>
                <h1
                  className={`text-xl font-bold tracking-tight mt-0.5 ${ui.textPrimary}`}
                >
                  {BRAND_NAME} {loginMode === "admin" ? "Admin" : "Staff"}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              title={isDay ? "Switch to Night Mode" : "Switch to Day Mode"}
              className={`p-2 rounded-xl border cursor-pointer shrink-0 ${ui.secondaryBtn}`}
            >
              {isDay ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-300" />
              )}
            </button>
          </div>

          <div
            className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${ui.mutedInputBg}`}
          >
            <button
              type="button"
              onClick={() => {
                setLoginMode("admin");
                setLoginEmail("");
                setAuthError("");
              }}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                loginMode === "admin" ? ui.navActive : ui.textMuted
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode("staff");
                setAuthError("");
              }}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                loginMode === "staff" ? ui.navActive : ui.textMuted
              }`}
            >
              <UserCog className="w-4 h-4" />
              Staff
            </button>
          </div>

          {loginMode === "staff" && (
            <div className="space-y-1.5">
              <label
                className={`block text-xs font-medium ${ui.textSecondary}`}
              >
                Staff Email
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="staff@maveron.store"
                className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className={`block text-xs font-medium ${ui.textSecondary}`}>
              {loginMode === "admin" ? "Admin Password" : "Staff Password"}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  loginMode === "admin"
                    ? "Enter admin password"
                    : "Enter staff password"
                }
                className={`w-full border rounded-xl px-3.5 py-2.5 pr-10 text-sm outline-none ${ui.inputBg}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer ${ui.textMuted} hover:opacity-80`}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {authError && (
            <div
              className={`text-xs font-medium px-3.5 py-2.5 rounded-xl border ${
                isDay
                  ? "bg-rose-50 border-rose-200 text-rose-700"
                  : "bg-rose-950/60 border-rose-800/60 text-rose-300"
              }`}
            >
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className={`w-full py-3 rounded-xl text-sm tracking-wide cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
          >
            {authLoading
              ? "Verifying Access..."
              : loginMode === "admin"
              ? "Login as Admin"
              : "Login as Staff"}
          </button>

          <div
            className={`pt-3 border-t flex items-center justify-between text-xs ${ui.divider} ${ui.textMuted}`}
          >
            <Link href="/" className="hover:underline font-medium">
              ← Back to {BRAND_NAME} Store
            </Link>
            <Link href="/track-order" className="hover:underline font-medium">
              Track Order
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const allNavItems: {
    key: AdminSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    requiredPerm: StaffPermissionKey;
  }[] = [
    {
      key: "overview",
      label: "Dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
      requiredPerm: "overview",
    },
    {
      key: "stock",
      label: "Stock & Ledger",
      icon: <Package className="w-4 h-4" />,
      requiredPerm: "stock",
    },
    {
      key: "sales",
      label: "Sales",
      icon: <BarChart3 className="w-4 h-4" />,
      requiredPerm: "sales",
    },
    {
      key: "orders",
      label: "Orders",
      icon: <ShoppingBag className="w-4 h-4" />,
      badge: stats.pendingCount > 0 ? stats.pendingCount : undefined,
      requiredPerm: "orders",
    },
    {
      key: "courier",
      label: "Courier",
      icon: <Truck className="w-4 h-4" />,
      badge: stats.dispatchedCount,
      requiredPerm: "courier",
    },
    {
      key: "products",
      label: "Products",
      icon: <Package className="w-4 h-4" />,
      badge: products.length,
      requiredPerm: "products",
    },
    {
      key: "coupons",
      label: "Coupons",
      icon: <Tag className="w-4 h-4" />,
      badge: stats.activeCouponsCount,
      requiredPerm: "coupons",
    },
    {
      key: "customers",
      label: "Customers",
      icon: <Users className="w-4 h-4" />,
      badge: customersList.length,
      requiredPerm: "customers",
    },
    {
      key: "users",
      label: "Users",
      icon: <UserCheck className="w-4 h-4" />,
      badge: loggedInUsers.length,
      requiredPerm: "users",
    },
    {
      key: "subscribers",
      label: "Subscribers",
      icon: <Mail className="w-4 h-4" />,
      badge: subscribers.length,
      requiredPerm: "subscribers",
    },
    {
      key: "reviews",
      label: "Reviews",
      icon: <Star className="w-4 h-4" />,
      badge: reviews.length,
      requiredPerm: "reviews",
    },
    {
      key: "staffs",
      label: "Staffs Activity",
      icon: <UserCog className="w-4 h-4" />,
      badge: staffAccounts.length,
      requiredPerm: "staffs",
    },
    {
      key: "activity",
      label: "Timeline",
      icon: <Activity className="w-4 h-4" />,
      badge: activityLogs.length,
      requiredPerm: "activity",
    },
    {
      key: "settings",
      label: "Settings",
      icon: <Settings className="w-4 h-4" />,
      requiredPerm: "settings",
    },
  ];

  const navItems = allNavItems.filter((item) => {
    if (adminRole === "admin") return true;
    return hasPermission(item.requiredPerm);
  });

  const handleSelectSection = (sec: AdminSection) => {
    const targetNav = allNavItems.find((n) => n.key === sec);
    if (adminRole === "staff") {
      if (targetNav?.requiredPerm && !hasPermission(targetNav.requiredPerm)) {
        showToast("আপনার এই সেকশনে প্রবেশের পারমিশন নেই");
        return;
      }
    }
    setActiveSection(sec);
    persistSection(sec);

    if (sec === "users") {
      void loadLoggedInUsers();
    } else if (sec === "reviews") {
      void loadLocalReviews();
    }
  };

  return (
    <div style={rootStyle} className={`min-h-screen flex flex-col ${ui.pageBg}`}>
   

      {feedbackMsg && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] text-xs sm:text-sm font-medium px-4 py-2.5 rounded-full shadow-md border ${
            isDay
              ? "bg-slate-900 text-white border-slate-800"
              : "bg-[#1C1F26] text-zinc-100 border-zinc-700"
          }`}
        >
          {feedbackMsg}
        </div>
      )}
<div className="flex-1 flex min-w-0 print:hidden">
       {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex w-64 shrink-0 flex-col justify-between p-4 border-r ${ui.sidebarBg}`}
        >
          <div className="space-y-6">
            <div className="px-2 pt-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={LOGO_SRC}
                  alt={BRAND_NAME}
                  className="h-8 w-auto object-contain rounded-md shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
                <div className="min-w-0">
                  <p
                    className={`text-[10px] font-semibold uppercase tracking-[0.14em] truncate ${ui.textMuted}`}
                  >
                    {adminRole === "admin" ? "Store Operations" : "Staff Portal"}
                  </p>
                  <h2
                    className={`text-base font-bold tracking-wide leading-tight truncate ${ui.textPrimary}`}
                  >
                    {deliverySettings.storeName || BRAND_NAME}
                  </h2>
                </div>
              </div>
              <span
                className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md border shrink-0 ${
                  adminRole === "admin"
                    ? isDay
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                    : ui.secondaryBtn
                }`}
              >
                {adminRole}
              </span>
            </div>

            {navItems.length === 0 ? (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1 ${ui.subCardBg}`}
              >
                <p className={`font-semibold ${ui.textPrimary}`}>
                  No Section Access
                </p>
                <p className={ui.textMuted}>
                  No sections are enabled for this staff account yet.
                </p>
              </div>
            ) : (
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const isActive = activeSection === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectSection(item.key)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                        isActive ? ui.navActive : ui.navIdle
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0 truncate">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === "number" && (
                        <span
                          className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border shrink-0 ${
                            isActive
                              ? isDay
                                ? "bg-slate-800 text-white border-slate-700"
                                : "bg-zinc-900 text-zinc-100 border-zinc-700"
                              : ui.mutedInputBg
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <div className={`space-y-1.5 pt-4 border-t ${ui.divider}`}>
            <Link
              href="/"
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ${ui.navIdle}`}
            >
              <span>Open Live Store</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                isDay
                  ? "text-rose-700 hover:bg-rose-50"
                  : "text-rose-400 hover:bg-rose-950/50"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0 truncate">
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Logout</span>
              </span>
              <span className={`text-[11px] font-normal truncate ${ui.textMuted}`}>
                {adminActorName}
              </span>
            </button>
          </div>
        </aside>

       {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden fixed inset-0 z-50 flex bg-black/60"
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className={`w-64 h-full p-4 flex flex-col justify-between overflow-y-auto border-r ${ui.sidebarBg}`}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2 px-1 pt-1">
                  <div className="min-w-0">
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-[0.14em] truncate ${ui.textMuted}`}
                    >
                      {adminRole === "admin" ? "Store Operations" : "Staff Portal"}
                    </p>
                    <h2
                      className={`text-base font-bold tracking-wide truncate ${ui.textPrimary}`}
                    >
                      {deliverySettings.storeName || BRAND_NAME}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    aria-label="Close menu"
                    className={`p-1.5 rounded-lg cursor-pointer shrink-0 ${ui.navIdle}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {navItems.length === 0 ? (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${ui.subCardBg}`}
                  >
                    <p className={`font-semibold ${ui.textPrimary}`}>
                      No Section Access
                    </p>
                    <p className={ui.textMuted}>
                      No sections are enabled for this staff account yet.
                    </p>
                  </div>
                ) : (
                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const isActive = activeSection === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            handleSelectSection(item.key);
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                            isActive ? ui.navActive : ui.navIdle
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0 truncate">
                            {item.icon}
                            <span className="truncate">{item.label}</span>
                          </span>
                          {typeof item.badge === "number" && (
                            <span
                              className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border shrink-0 ${
                                isActive
                                  ? isDay
                                    ? "bg-slate-800 text-white border-slate-700"
                                    : "bg-zinc-900 text-zinc-100 border-zinc-700"
                                  : ui.mutedInputBg
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                )}
              </div>

              <div className={`space-y-1.5 pt-3 border-t ${ui.divider}`}>
                <Link
                  href="/"
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ${ui.navIdle}`}
                >
                  <span>Open Live Store</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    void handleLogout();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    isDay
                      ? "text-rose-700 hover:bg-rose-50"
                      : "text-rose-400 hover:bg-rose-950/50"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 truncate">
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Logout</span>
                  </span>
                  <span className={`text-[11px] font-normal truncate ${ui.textMuted}`}>
                    {adminActorName}
                  </span>
                </button>
              </div>
            </aside>
          </div>
        )}

{/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header
            className={`sticky top-0 z-20 border-b px-4 sm:px-6 h-16 flex items-center justify-between gap-3 ${ui.headerBg}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open menu"
                className={`lg:hidden p-2 rounded-xl border cursor-pointer ${ui.secondaryBtn}`}
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="truncate flex items-center gap-2">
                <h1
                  className={`text-base sm:text-lg font-bold capitalize truncate ${ui.textPrimary}`}
                >
                  {activeSection === "staffs"
                    ? "Staff Activity & Access"
                    : activeSection === "coupons"
                    ? "Coupons & Store Sync"
                    : activeSection}
                </h1>
                <span
                  className={`hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border uppercase ${ui.secondaryBtn}`}
                >
                  {adminRole}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`hidden sm:flex items-center border rounded-xl px-3 py-1.5 w-48 md:w-64 ${ui.mutedInputBg}`}
              >
                <Search className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`} />
                <input
                  type="text"
                  placeholder="Search orders, TrxID, users..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className={`bg-transparent text-xs sm:text-sm outline-none w-full ${ui.textPrimary} ${
                    isDay
                      ? "placeholder:text-slate-400"
                      : "placeholder:text-zinc-500"
                  }`}
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch("")}
                    aria-label="Clear search"
                    className={`cursor-pointer ${ui.textMuted} hover:opacity-80`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleManualStorefrontSync()}
                disabled={syncingStorefront}
                title="Sync coupons, pricing and delivery settings to storefront"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.secondaryBtn}`}
              >
                <Radio
                  className={`w-3.5 h-3.5 ${
                    syncingStorefront ? "animate-pulse" : "text-emerald-400"
                  }`}
                />
                <span>{syncingStorefront ? "Syncing..." : "Sync Store"}</span>
              </button>

              {/* Notification Bell + Unread Badge + Dropdown */}
              <div ref={notifDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  title="Order & Activity Notifications"
                  className={`relative p-2 rounded-xl border cursor-pointer transition ${ui.secondaryBtn}`}
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifCount > 0 && (
                    <span
                      className={`-top-1.5 -right-1.5 absolute min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold tabular-nums flex items-center justify-center ${
                        isDay
                          ? "bg-rose-600 text-white"
                          : "bg-rose-500 text-white"
                      }`}
                    >
                      {unreadNotifCount > 99 ? "99+" : unreadNotifCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    className={`fixed sm:absolute right-3 sm:right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-md rounded-2xl border shadow-2xl z-50 overflow-hidden ${ui.cardBg}`}
                  >
                    {/* Dropdown Header */}
                    <div
                      className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${ui.divider}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-bold ${ui.textPrimary}`}
                        >
                          Notifications
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border tabular-nums ${ui.secondaryBtn}`}
                        >
                          {unreadNotifCount} unread
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextSound = !notifSoundEnabled;
                            setNotifSoundEnabled(nextSound);
                            if (nextSound) {
                              window.setTimeout(() => playNotificationSound(), 50);
                            }
                          }}
                          className={`text-[11px] font-semibold px-2 py-1 rounded-lg border cursor-pointer ${ui.secondaryBtn}`}
                          title="Toggle alert sound"
                        >
                          {notifSoundEnabled ? "Sound ON" : "Sound OFF"}
                        </button>

                        {unreadNotifCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllNotifsRead}
                            className={`text-[11px] font-semibold px-2 py-1 rounded-lg border cursor-pointer ${ui.secondaryBtn}`}
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-800/40">
                      {adminNotifications.length === 0 ? (
                        <div className="p-6 text-center space-y-1">
                          <p
                            className={`text-xs font-semibold ${ui.textPrimary}`}
                          >
                            No new notifications
                          </p>
                          <p className={`text-[11px] ${ui.textMuted}`}>
                            New orders and courier/audit alerts will appear here.
                          </p>
                        </div>
                      ) : (
                        adminNotifications.map((item) => {
                          const isUnread = !readNotifIds.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleOpenNotification(item)}
                              className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition cursor-pointer ${
                                ui.hoverRow
                              } ${
                                isUnread
                                  ? isDay
                                    ? "bg-sky-50/60"
                                    : "bg-zinc-800/35"
                                  : ""
                              }`}
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  {isUnread && (
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                                  )}
                                  <span
                                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                                      item.tone === "order"
                                        ? isDay
                                          ? "bg-amber-50 text-amber-700 border-amber-200"
                                          : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                                        : ui.secondaryBtn
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                  {item.time && (
                                    <span
                                      className={`text-[10px] tabular-nums ${ui.textMuted}`}
                                    >
                                      {formatDateTimeBD(item.time)}
                                    </span>
                                  )}
                                </div>

                                <p
                                  className={`text-xs font-bold truncate ${ui.textPrimary}`}
                                >
                                  {item.title}
                                </p>
                                <p
                                  className={`text-[11px] truncate ${ui.textMuted}`}
                                >
                                  {item.subtitle}
                                </p>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Dropdown Footer */}
                    {adminNotifications.length > 0 && (
                      <div
                        className={`px-4 py-2.5 border-t flex items-center justify-between text-xs ${ui.divider}`}
                      >
                        <button
                          type="button"
                          onClick={handleClearAllNotifs}
                          className="text-rose-400 hover:underline font-semibold cursor-pointer"
                        >
                          Clear list
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            handleSelectSection("orders");
                          }}
                          className={`font-semibold hover:underline cursor-pointer ${ui.textSecondary}`}
                        >
                          View all orders →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleTheme}
                title={isDay ? "Switch to Night Mode" : "Switch to Day Mode"}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
              >
                {isDay ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-slate-700" />
                    <span className="hidden md:inline">Night</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                    <span className="hidden md:inline">Day</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void fetchDashboardData()}
                title="Refresh dashboard data"
                aria-label="Refresh dashboard data"
                className={`p-2 rounded-xl border cursor-pointer ${ui.secondaryBtn}`}
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`}
                />
              </button>

              <Link
                href="/"
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold ${ui.primaryBtn}`}
              >
                <span>Store</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </header>

          {/* Main Content Body */}
          <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
            {adminRole === "staff" && navItems.length === 0 ? (
              <div
                className={`p-8 rounded-2xl border text-center space-y-3 ${ui.cardBg}`}
              >
                <ShieldCheck className="w-10 h-10 mx-auto text-amber-400" />
                <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                  No Section Access Assigned Yet
                </h2>
                <p
                  className={`text-xs sm:text-sm max-w-md mx-auto ${ui.textMuted}`}
                >
                  Your staff account does not have section access enabled yet.
                  Ask the store owner or admin to assign your permissions.
                </p>
              </div>
            ) : (
              <>
                {/* 4 Key Stats Cards */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                  <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs font-medium ${ui.textMuted}`}>
                      Total Revenue
                    </p>
                    <p
                      className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${ui.textPrimary}`}
                    >
                      ৳{stats.revenue.toLocaleString()}
                    </p>
                    <p
                      className={`text-[11px] font-medium mt-1 tabular-nums ${
                        isDay ? "text-emerald-700" : "text-emerald-400"
                      }`}
                    >
                      Today: ৳{salesReport.dailyRevenue.toLocaleString()} (
                      {salesReport.dailyCount}) • Month: ৳
                      {salesReport.monthlyRevenue.toLocaleString()}
                    </p>
                  </div>

                  <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs font-medium ${ui.textMuted}`}>
                      Pending Orders
                    </p>
                    <p
                      className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${
                        stats.pendingCount > 0
                          ? isDay
                            ? "text-amber-700"
                            : "text-amber-400"
                          : ui.textPrimary
                      }`}
                    >
                      {stats.pendingCount}
                    </p>
                    <p
                      className={`text-[11px] font-medium mt-1 tabular-nums ${ui.textMuted}`}
                    >
                      Shipped: {stats.dispatchedCount} • Delivered:{" "}
                      {stats.deliveredCount}
                    </p>
                  </div>

                  <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs font-medium ${ui.textMuted}`}>
                      Low Stock Items
                    </p>
                    <p
                      className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${
                        stats.lowStockCount > 0
                          ? isDay
                            ? "text-rose-700"
                            : "text-rose-400"
                          : ui.textPrimary
                      }`}
                    >
                      {stats.lowStockCount}
                    </p>
                    <p
                      className={`text-[11px] font-medium mt-1 tabular-nums ${ui.textMuted}`}
                    >
                      {stats.activeCouponsCount} active coupons •{" "}
                      {products.length} products
                    </p>
                  </div>

                  <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs font-medium ${ui.textMuted}`}>
                      Monthly Revenue
                    </p>
                    <p
                      className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${
                        isDay ? "text-emerald-700" : "text-emerald-400"
                      }`}
                    >
                      ৳{salesReport.monthlyRevenue.toLocaleString()}
                    </p>
                    <p
                      className={`text-[11px] font-medium mt-1 tabular-nums ${ui.textMuted}`}
                    >
                      {loggedInUsers.length} users • {subscribers.length}{" "}
                      subscribers
                    </p>
                  </div>
                </div>

{/* OVERVIEW SECTION */}
                {activeSection === "overview" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Last 7 Active Orders Bar Chart */}
                      <div
                        className={`lg:col-span-7 p-5 rounded-2xl border space-y-4 ${ui.cardBg}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h2
                              className={`text-base font-bold flex items-center gap-1.5 ${ui.textPrimary}`}
                            >
                              <TrendingUp className="w-4 h-4" />
                              Recent Active Orders Value
                            </h2>
                            <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                              Last 7 valid orders excluding cancelled &amp; returned
                            </p>
                          </div>

<button
        type="button"
        onClick={() => handleSelectSection("stock")}
        className={`text-xs font-semibold border px-3 py-1.5 rounded-xl cursor-pointer transition ${ui.secondaryBtn}`}
      >
        Stock & Ledger
      </button>

                          {hasPermission("sales") && (
                            <button
                              type="button"
                              onClick={() => handleSelectSection("sales")}
                              className={`text-xs font-semibold border px-3 py-1.5 rounded-xl cursor-pointer ${ui.secondaryBtn}`}
                            >
                              Sales Report
                            </button>
                          )}
                        </div>

                        {stats.recentSeries.length === 0 ? (
                          <p
                            className={`text-xs py-10 text-center ${ui.textMuted}`}
                          >
                            No active order data available yet.
                          </p>
                        ) : (
                          <div
                            className={`h-44 flex items-end gap-3 pt-4 px-2 border-b ${ui.divider}`}
                          >
                            {stats.recentSeries.map((pt, idx) => {
                              const heightPct = Math.max(
                                12,
                                Math.round((pt.amount / maxChartAmount) * 100)
                              );
                              return (
                                <div
                                  key={`${pt.label}-${idx}`}
                                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                                >
                                  <span
                                    className={`text-[10px] font-semibold tabular-nums ${ui.textSecondary}`}
                                  >
                                    ৳{pt.amount.toLocaleString()}
                                  </span>
                                  <div
                                    style={{ height: `${heightPct}%` }}
                                    className={`w-full max-w-[34px] rounded-t-md ${ui.barFill}`}
                                  />
                                  <span
                                    className={`text-[11px] font-medium tabular-nums ${ui.textMuted}`}
                                  >
                                    {pt.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Category Distribution */}
                      <div
                        className={`lg:col-span-5 p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${ui.cardBg}`}
                      >
                        <div>
                          <h2
                            className={`text-base font-bold ${ui.textPrimary}`}
                          >
                            Products by Category
                          </h2>
                          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                            7 store categories • {products.length} total items
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          {stats.categoryCounts.map((cat) => (
                            <div key={cat.label}>
                              <div className="flex justify-between text-xs font-medium mb-1 tabular-nums">
                                <span className={ui.textSecondary}>
                                  {cat.label}
                                </span>
                                <span className={ui.textMuted}>
                                  {cat.count}
                                </span>
                              </div>
                              <div
                                className={`w-full h-1.5 rounded-full overflow-hidden ${ui.barTrack}`}
                              >
                                <div
                                  style={{
                                    width: `${
                                      products.length > 0
                                        ? Math.round(
                                            (cat.count / products.length) * 100
                                          )
                                        : 0
                                    }%`,
                                  }}
                                  className={`h-full rounded-full ${ui.barFill}`}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div
                          className={`pt-2.5 border-t flex items-center justify-between text-xs ${ui.divider}`}
                        >
                          <span className={ui.textMuted}>
                            Auto-deduct stock on order
                          </span>
                          <span className={`font-semibold ${ui.textSecondary}`}>
                            {autoDeductStock ? "Enabled" : "Off"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Needs Attention: Pending Orders & Low Stock */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div
                        className={`p-5 rounded-2xl border space-y-3 ${ui.cardBg}`}
                      >
                        <div className="flex items-center justify-between">
                          <h2
                            className={`text-sm sm:text-base font-bold flex items-center gap-2 ${ui.textPrimary}`}
                          >
                            <Clock className="w-4 h-4 text-amber-400" />
                            Pending Orders Queue (
                            {
                              orders.filter(
                                (o) => (o.status || "Pending") === "Pending"
                              ).length
                            }
                            )
                          </h2>
                          {hasPermission("orders") && (
                            <button
                              type="button"
                              onClick={() => handleSelectSection("orders")}
                              className={`text-xs font-semibold hover:underline cursor-pointer ${ui.textSecondary}`}
                            >
                              Orders →
                            </button>
                          )}
                        </div>

                        {orders.filter(
                          (o) => (o.status || "Pending") === "Pending"
                        ).length === 0 ? (
                          <p
                            className={`text-xs py-4 text-center ${ui.textMuted}`}
                          >
                            No pending orders right now.
                          </p>
                        ) : (
                          <div className={`divide-y ${ui.divider}`}>
                            {orders
                              .filter(
                                (o) => (o.status || "Pending") === "Pending"
                              )
                              .slice(0, 4)
                              .map((pOrd) => (
                                <div
                                  key={pOrd._id}
                                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p
                                      className={`font-semibold truncate ${ui.textPrimary}`}
                                    >
                                      #{pOrd._id.slice(-6)} •{" "}
                                      {pOrd.customerName}
                                    </p>
                                    <p
                                      className={`font-mono truncate ${ui.textMuted}`}
                                    >
                                      {pOrd.phone}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2.5 shrink-0">
                                    <span
                                      className={`font-bold tabular-nums ${ui.textPrimary}`}
                                    >
                                      ৳
                                      {Number(
                                        pOrd.totalAmount
                                      ).toLocaleString()}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrder(pOrd)}
                                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                    >
                                      Review
                                    </button>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>

                      <div
                        className={`p-5 rounded-2xl border space-y-3 ${ui.cardBg}`}
                      >
                        <div className="flex items-center justify-between">
                          <h2
                            className={`text-sm sm:text-base font-bold flex items-center gap-2 ${ui.textPrimary}`}
                          >
                            <AlertCircle className="w-4 h-4 text-rose-400" />
                            Low Stock Products (
                            {
                              products.filter(
                                (p) =>
                                  typeof p.stock === "number" && p.stock <= 3
                              ).length
                            }
                            )
                          </h2>
                          {hasPermission("products") && (
                            <button
                              type="button"
                              onClick={() => handleSelectSection("products")}
                              className={`text-xs font-semibold hover:underline cursor-pointer ${ui.textSecondary}`}
                            >
                              Inventory →
                            </button>
                          )}
                        </div>

                        {products.filter(
                          (p) => typeof p.stock === "number" && p.stock <= 3
                        ).length === 0 ? (
                          <p
                            className={`text-xs py-4 text-center ${ui.textMuted}`}
                          >
                            All products have sufficient stock.
                          </p>
                        ) : (
                          <div className={`divide-y ${ui.divider}`}>
                            {products
                              .filter(
                                (p) =>
                                  typeof p.stock === "number" && p.stock <= 3
                              )
                              .slice(0, 4)
                              .map((lowProd) => (
                                <div
                                  key={lowProd._id}
                                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p
                                      className={`font-semibold truncate ${ui.textPrimary}`}
                                    >
                                      {lowProd.name}
                                    </p>
                                    <p className={ui.textMuted}>
                                      {normalizeSubCategoryLabel(
                                        lowProd.subCategory,
                                        lowProd.category
                                      )}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span
                                      className={`px-2 py-0.5 rounded-full border font-bold tabular-nums ${
                                        isDay
                                          ? "bg-rose-50 text-rose-700 border-rose-200"
                                          : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                      }`}
                                    >
                                      {lowProd.stock ?? 0} left
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(lowProd)}
                                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                    >
                                      Restock
                                    </button>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Recent Orders */}
                    <div
                      className={`p-5 rounded-2xl border space-y-4 ${ui.cardBg}`}
                    >
                      <div className="flex items-center justify-between">
                        <h2
                          className={`text-base font-bold ${ui.textPrimary}`}
                        >
                          Recent Orders
                        </h2>
                        {hasPermission("orders") && (
                          <button
                            type="button"
                            onClick={() => handleSelectSection("orders")}
                            className={`text-xs font-semibold hover:underline cursor-pointer ${ui.textSecondary}`}
                          >
                            Manage All Orders →
                          </button>
                        )}
                      </div>

                      {orders.length === 0 ? (
                        <p
                          className={`text-sm py-4 text-center ${ui.textMuted}`}
                        >
                          No orders found.
                        </p>
                      ) : (
                        <div className={`divide-y ${ui.divider}`}>
                          {orders.slice(0, 5).map((ord) => {
                            const pay = extractPaymentInfo(ord.address);
                            return (
                              <div
                                key={ord._id}
                                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`font-semibold text-sm ${ui.textPrimary}`}
                                    >
                                      {ord.customerName}
                                    </span>
                                    <span
                                      className={`text-xs font-mono ${ui.textMuted}`}
                                    >
                                      {ord.phone}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadgeStyle(
                                        ord.status || "Pending",
                                        isDay
                                      )}`}
                                    >
                                      {ord.status || "Pending"}
                                    </span>
                                    {isWalletMethod(pay.method) && (
                                      <span
                                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                          ord.paymentVerified
                                            ? isDay
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                              : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                            : isDay
                                            ? "bg-amber-50 text-amber-700 border-amber-200"
                                            : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                                        }`}
                                      >
                                        {pay.method}
                                        {pay.trxId ? ` • ${pay.trxId}` : ""} •{" "}
                                        {ord.paymentVerified
                                          ? "Verified"
                                          : "Unverified"}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                  <span
                                    className={`text-sm font-bold tabular-nums ${ui.textPrimary}`}
                                  >
                                    ৳{Number(ord.totalAmount).toLocaleString()}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrder(ord)}
                                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${ui.secondaryBtn}`}
                                  >
                                    Details
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STOCK & LEDGER SECTION */}
                {activeSection === "stock" && <StockManagerTab />}

               {/* SALES SECTION + PRODUCT-WISE SALES ANALYTICS */}
                {activeSection === "sales" && (
                  <div className="space-y-6">
                    {/* Period Selector Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button
                        type="button"
                        onClick={() => setSalesPeriodTab("daily")}
                        className={`text-left p-5 rounded-2xl border cursor-pointer transition-all ${
                          ui.cardBg
                        } ${
                          salesPeriodTab === "daily"
                            ? isDay
                              ? "border-slate-700 ring-2 ring-slate-300"
                              : "border-zinc-400 ring-2 ring-zinc-700/60"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                          >
                            Daily Sales
                          </span>
                          <span
                            className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border ${
                              isDay
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                            }`}
                          >
                            {salesReport.dailyCount} orders
                          </span>
                        </div>
                        <p
                          className={`text-2xl sm:text-3xl font-bold mt-2 tabular-nums ${ui.textPrimary}`}
                        >
                          ৳{salesReport.dailyRevenue.toLocaleString()}
                        </p>
                        <p
                          className={`text-xs mt-1.5 tabular-nums ${ui.textMuted}`}
                        >
                          Units sold today:{" "}
                          <strong className={ui.textSecondary}>
                            {salesReport.dailyUnits}
                          </strong>
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSalesPeriodTab("monthly")}
                        className={`text-left p-5 rounded-2xl border cursor-pointer transition-all ${
                          ui.cardBg
                        } ${
                          salesPeriodTab === "monthly"
                            ? isDay
                              ? "border-slate-700 ring-2 ring-slate-300"
                              : "border-zinc-400 ring-2 ring-zinc-700/60"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                          >
                            Monthly Sales
                          </span>
                          <span
                            className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border ${ui.mutedInputBg}`}
                          >
                            {salesReport.monthlyCount} orders
                          </span>
                        </div>
                        <p
                          className={`text-2xl sm:text-3xl font-bold mt-2 tabular-nums ${ui.textPrimary}`}
                        >
                          ৳{salesReport.monthlyRevenue.toLocaleString()}
                        </p>
                        <p
                          className={`text-xs mt-1.5 tabular-nums ${ui.textMuted}`}
                        >
                          Units sold this month:{" "}
                          <strong className={ui.textSecondary}>
                            {salesReport.monthlyUnits}
                          </strong>
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSalesPeriodTab("yearly")}
                        className={`text-left p-5 rounded-2xl border cursor-pointer transition-all ${
                          ui.cardBg
                        } ${
                          salesPeriodTab === "yearly"
                            ? isDay
                              ? "border-slate-700 ring-2 ring-slate-300"
                              : "border-zinc-400 ring-2 ring-zinc-700/60"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                          >
                            Yearly Sales
                          </span>
                          <span
                            className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border ${
                              isDay
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                            }`}
                          >
                            {salesReport.yearlyCount} orders
                          </span>
                        </div>
                        <p
                          className={`text-2xl sm:text-3xl font-bold mt-2 tabular-nums ${ui.textPrimary}`}
                        >
                          ৳{salesReport.yearlyRevenue.toLocaleString()}
                        </p>
                        <p
                          className={`text-xs mt-1.5 tabular-nums ${ui.textMuted}`}
                        >
                          Units this year:{" "}
                          <strong className={ui.textSecondary}>
                            {salesReport.yearlyUnits}
                          </strong>{" "}
                          • All-time: ৳
                          {salesReport.allTimeRevenue.toLocaleString()}
                        </p>
                      </button>
                    </div>

                    {/* Product-Wise Sales Performance */}
                    <div
                      className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                    >
                      <div
                        className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-4 ${ui.divider}`}
                      >
                        <div>
                          <h2
                            className={`text-base sm:text-lg font-bold flex items-center gap-2 capitalize ${ui.textPrimary}`}
                          >
                            <TrendingUp className="w-4 h-4 text-emerald-400" />
                            Product Sales Breakdown ({salesPeriodTab})
                          </h2>
                          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                            Sold quantity, order count, and demand status by
                            product
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div
                            className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
                          >
                            <Search
                              className={`w-3.5 h-3.5 mr-1.5 shrink-0 ${ui.textMuted}`}
                            />
                            <input
                              type="text"
                              placeholder="Search product..."
                              value={salesProductSearch}
                              onChange={(e) =>
                                setSalesProductSearch(e.target.value)
                              }
                              className={`bg-transparent text-xs outline-none w-36 sm:w-44 ${ui.textPrimary} ${
                                isDay
                                  ? "placeholder:text-slate-400"
                                  : "placeholder:text-zinc-500"
                              }`}
                            />
                          </div>

                          <div
                            className={`inline-flex rounded-xl p-1 border ${ui.mutedInputBg}`}
                          >
                            <button
                              type="button"
                              onClick={() => setSalesProductSort("top")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                salesProductSort === "top"
                                  ? ui.navActive
                                  : ui.textMuted
                              }`}
                            >
                              Best Selling
                            </button>
                            <button
                              type="button"
                              onClick={() => setSalesProductSort("low")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                salesProductSort === "low"
                                  ? ui.navActive
                                  : ui.textMuted
                              }`}
                            >
                              Slow Moving
                            </button>
                            <button
                              type="button"
                              onClick={() => setSalesProductSort("revenue")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                salesProductSort === "revenue"
                                  ? ui.navActive
                                  : ui.textMuted
                              }`}
                            >
                              Top Revenue
                            </button>
                          </div>
                        </div>
                      </div>

                      {sortedSalesProducts.length === 0 ? (
                        <p
                          className={`text-sm py-6 text-center ${ui.textMuted}`}
                        >
                          No product sales records match your filter.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                              <tr
                                className={`border-b ${ui.divider} ${ui.textMuted}`}
                              >
                                <th className="py-2.5 px-3 font-semibold">
                                  #
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Product
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Category
                                </th>
                                <th className="py-2.5 px-3 font-semibold text-center">
                                  Sold Qty
                                </th>
                                <th className="py-2.5 px-3 font-semibold text-center">
                                  Orders
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Demand
                                </th>
                                <th className="py-2.5 px-3 font-semibold text-right">
                                  Revenue
                                </th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${ui.divider}`}>
                              {sortedSalesProducts.map((item, idx) => {
                                const maxUnits = Math.max(
                                  ...salesReport.productPerformance.map(
                                    (p) => p.unitsSold
                                  ),
                                  1
                                );
                                const ratio = item.unitsSold / maxUnits;
                                const demandLabel =
                                  item.unitsSold === 0
                                    ? "No Sales"
                                    : ratio >= 0.65
                                    ? "High Demand"
                                    : ratio >= 0.25
                                    ? "Steady"
                                    : "Slow Moving";

                                const demandStyle =
                                  item.unitsSold === 0
                                    ? isDay
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                    : ratio >= 0.65
                                    ? isDay
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                    : ratio >= 0.25
                                    ? isDay
                                      ? "bg-sky-50 text-sky-700 border-sky-200"
                                      : "bg-sky-950/70 text-sky-300 border-sky-800/60"
                                    : isDay
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-amber-950/70 text-amber-300 border-amber-800/60";

                                return (
                                  <tr key={item.key} className={ui.hoverRow}>
                                    <td
                                      className={`py-3 px-3 font-mono text-xs tabular-nums ${ui.textMuted}`}
                                    >
                                      #{idx + 1}
                                    </td>
                                    <td className="py-3 px-3">
                                      <div className="flex items-center gap-2.5">
                                        {item.image && (
                                          <img
                                            src={item.image}
                                            alt={item.name}
                                            className="w-8 h-8 rounded-lg object-cover shrink-0"
                                          />
                                        )}
                                        <div className="min-w-0">
                                          <p
                                            className={`font-semibold truncate ${ui.textPrimary}`}
                                          >
                                            {item.name}
                                          </p>
                                          <p
                                            className={`text-[11px] tabular-nums ${ui.textMuted}`}
                                          >
                                            Stock: {item.stock}
                                          </p>
                                        </div>
                                      </div>
                                    </td>
                                    <td
                                      className={`py-3 px-3 text-xs ${ui.textSecondary}`}
                                    >
                                      {item.category}
                                    </td>
                                    <td className="py-3 px-3 text-center">
                                      <span
                                        className={`font-bold text-sm tabular-nums ${ui.textPrimary}`}
                                      >
                                        {item.unitsSold} pcs
                                      </span>
                                    </td>
                                    <td
                                      className={`py-3 px-3 text-center text-xs tabular-nums ${ui.textSecondary}`}
                                    >
                                      {item.orderCount}
                                    </td>
                                    <td className="py-3 px-3">
                                      <span
                                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border whitespace-nowrap ${demandStyle}`}
                                      >
                                        {demandLabel}
                                      </span>
                                    </td>
                                    <td
                                      className={`py-3 px-3 font-bold text-right whitespace-nowrap tabular-nums ${ui.textPrimary}`}
                                    >
                                      ৳{item.revenue.toLocaleString()}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Period Detailed Orders Report */}
                    <div
                      className={`p-5 sm:p-6 rounded-2xl border space-y-5 ${ui.cardBg}`}
                    >
                      <div
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${ui.divider}`}
                      >
                        <div>
                          <h2
                            className={`text-lg font-bold capitalize ${ui.textPrimary}`}
                          >
                            {salesPeriodTab} Sales Report
                          </h2>
                          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                            Excludes cancelled and returned orders
                          </p>
                        </div>

                        <div
                          className={`inline-flex rounded-xl p-1 border self-start sm:self-auto ${ui.mutedInputBg}`}
                        >
                          {(
                            ["daily", "monthly", "yearly"] as SalesPeriodTab[]
                          ).map((tab) => (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => setSalesPeriodTab(tab)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                                salesPeriodTab === tab
                                  ? ui.navActive
                                  : ui.textMuted
                              }`}
                            >
                              {tab}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        className={`grid grid-cols-2 sm:grid-cols-4 gap-3 border rounded-xl p-4 ${ui.subCardBg}`}
                      >
                        <div>
                          <p
                            className={`text-[11px] font-medium ${ui.textMuted}`}
                          >
                            Period Revenue
                          </p>
                          <p
                            className={`text-base sm:text-lg font-bold mt-0.5 tabular-nums ${ui.textPrimary}`}
                          >
                            ৳{salesReport.periodRevenue.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p
                            className={`text-[11px] font-medium ${ui.textMuted}`}
                          >
                            Valid Orders
                          </p>
                          <p
                            className={`text-base sm:text-lg font-bold mt-0.5 tabular-nums ${ui.textSecondary}`}
                          >
                            {salesReport.periodOrders.length}
                          </p>
                        </div>
                        <div>
                          <p
                            className={`text-[11px] font-medium ${ui.textMuted}`}
                          >
                            Units Sold
                          </p>
                          <p
                            className={`text-base sm:text-lg font-bold mt-0.5 tabular-nums ${
                              isDay ? "text-emerald-700" : "text-emerald-400"
                            }`}
                          >
                            {salesReport.periodUnits}
                          </p>
                        </div>
                        <div>
                          <p
                            className={`text-[11px] font-medium ${ui.textMuted}`}
                          >
                            Avg. Order Value
                          </p>
                          <p
                            className={`text-base sm:text-lg font-bold mt-0.5 tabular-nums ${ui.textPrimary}`}
                          >
                            ৳{salesReport.avgOrderValue.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {salesReport.periodOrders.length === 0 ? (
                        <p
                          className={`text-sm py-8 text-center ${ui.textMuted}`}
                        >
                          No valid orders recorded for the selected{" "}
                          {salesPeriodTab} period.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                              <tr
                                className={`border-b ${ui.divider} ${ui.textMuted}`}
                              >
                                <th className="py-2.5 px-3 font-semibold">
                                  Date
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Order ID
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Customer
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Payment
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Status
                                </th>
                                <th className="py-2.5 px-3 font-semibold text-right">
                                  Amount
                                </th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${ui.divider}`}>
                              {salesReport.periodOrders.map((ord) => {
                                const pay = extractPaymentInfo(ord.address);
                                const dt = parseOrderDate(ord.createdAt);
                                return (
                                  <tr
                                    key={ord._id}
                                    onClick={() => setSelectedOrder(ord)}
                                    className={`cursor-pointer ${ui.hoverRow}`}
                                  >
                                    <td
                                      className={`py-3 px-3 text-xs whitespace-nowrap ${ui.textMuted}`}
                                    >
                                      {dt.toLocaleDateString("en-GB", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })}
                                    </td>
                                    <td
                                      className={`py-3 px-3 font-mono text-xs ${ui.textSecondary}`}
                                    >
                                      #{ord._id.slice(-6)}
                                    </td>
                                    <td
                                      className={`py-3 px-3 font-semibold ${ui.textPrimary}`}
                                    >
                                      {ord.customerName}{" "}
                                      <span
                                        className={`font-mono text-xs ${ui.textMuted}`}
                                      >
                                        ({ord.phone})
                                      </span>
                                    </td>
                                    <td
                                      className={`py-3 px-3 text-xs font-medium ${ui.textSecondary}`}
                                    >
                                      {pay.method}
                                    </td>
                                    <td className="py-3 px-3">
                                      <span
                                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadgeStyle(
                                          ord.status || "Pending",
                                          isDay
                                        )}`}
                                      >
                                        {ord.status || "Pending"}
                                      </span>
                                    </td>
                                    <td
                                      className={`py-3 px-3 font-bold text-right whitespace-nowrap tabular-nums ${ui.textPrimary}`}
                                    >
                                      ৳
                                      {Number(ord.totalAmount).toLocaleString()}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {/* ORDERS SECTION + TRX ID CROSS-CHECK VERIFICATION */}
                {activeSection === "orders" && (
                  <div className="space-y-5">
                    {/* TrxID Cross-Check Box */}
                    <div
                      className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.cardBg}`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <h3
                            className={`text-sm sm:text-base font-bold flex items-center gap-2 ${ui.textPrimary}`}
                          >
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            TrxID Lookup &amp; Payment Verification
                          </h3>
                          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                            Cross-check bKash, Nagad, or Rocket TrxID or sender
                            number against orders
                          </p>
                        </div>

                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <div
                            className={`flex items-center rounded-xl px-3 py-2 border flex-1 md:w-72 ${ui.inputBg}`}
                          >
                            <CreditCard
                              className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`}
                            />
                            <input
                              type="text"
                              placeholder="Enter TrxID or sender number..."
                              value={trxLookupInput}
                              onChange={(e) =>
                                setTrxLookupInput(e.target.value)
                              }
                              className={`bg-transparent text-xs sm:text-sm font-mono outline-none w-full ${ui.textPrimary} ${
                                isDay
                                  ? "placeholder:text-slate-400"
                                  : "placeholder:text-zinc-500"
                              }`}
                            />
                            {trxLookupInput && (
                              <button
                                type="button"
                                onClick={() => setTrxLookupInput("")}
                                aria-label="Clear TrxID lookup"
                                className={`cursor-pointer ${ui.textMuted} hover:opacity-80`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {trxLookupInput.trim() && (
                        <div
                          className={`rounded-xl border p-3.5 space-y-2.5 ${ui.subCardBg}`}
                        >
                          {trxMatchedOrders.length === 0 ? (
                            <div className="flex items-center gap-2 text-xs text-rose-400 font-semibold">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>
                                No order matched &ldquo;{trxLookupInput}&rdquo;.
                              </span>
                            </div>
                          ) : (
                            trxMatchedOrders.map((mOrd) => {
                              const mPay = extractPaymentInfo(mOrd.address);
                              return (
                                <div
                                  key={mOrd._id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                >
                                  <div className="space-y-0.5">
                                    <p
                                      className={`font-bold ${ui.textPrimary}`}
                                    >
                                      #{mOrd._id.slice(-6)} —{" "}
                                      {mOrd.customerName} ({mOrd.phone})
                                    </p>
                                    <p
                                      className={`tabular-nums ${ui.textSecondary}`}
                                    >
                                      Method: <strong>{mPay.method}</strong> |
                                      TrxID:{" "}
                                      <strong className="font-mono">
                                        {mPay.trxId || "N/A"}
                                      </strong>{" "}
                                      {mPay.senderNumber
                                        ? `| Sender: ${mPay.senderNumber}`
                                        : ""}{" "}
                                      | Advance: ৳{mPay.advancePaid} | Total: ৳
                                      {Number(
                                        mOrd.totalAmount
                                      ).toLocaleString()}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleTogglePaymentVerified(mOrd, true)
                                      }
                                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                                        mOrd.paymentVerified
                                          ? isDay
                                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                            : "bg-emerald-950 text-emerald-300 border border-emerald-700"
                                          : ui.primaryBtn
                                      }`}
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      {mOrd.paymentVerified
                                        ? "Verified"
                                        : "Verify TrxID"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrder(mOrd)}
                                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                    >
                                      Details
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Customer Orders List */}
                    <div
                      className={`p-4 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <h2
                            className={`text-lg font-bold tabular-nums ${ui.textPrimary}`}
                          >
                            Orders ({filteredOrders.length})
                          </h2>
                          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                            Pending → Confirmed → Packed → Shipped → Delivered /
                            Returned / Cancelled
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <div
                            className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
                          >
                            <Search
                              className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`}
                            />
                            <input
                              type="text"
                              placeholder="Phone, order ID or TrxID..."
                              value={orderSearch}
                              onChange={(e) => setOrderSearch(e.target.value)}
                              className={`bg-transparent text-xs sm:text-sm outline-none w-full sm:w-52 ${ui.textPrimary} ${
                                isDay
                                  ? "placeholder:text-slate-400"
                                  : "placeholder:text-zinc-500"
                              }`}
                            />
                          </div>

                          <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className={`border rounded-xl px-3 py-2 text-xs sm:text-sm font-medium outline-none cursor-pointer ${ui.mutedInputBg}`}
                          >
                            <option value="All">All Statuses</option>
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {loadingData && orders.length === 0 ? (
                        <p
                          className={`text-sm py-6 text-center ${ui.textMuted}`}
                        >
                          Loading orders...
                        </p>
                      ) : filteredOrders.length === 0 ? (
                        <p
                          className={`text-sm py-6 text-center ${ui.textMuted}`}
                        >
                          No orders found matching your criteria.
                        </p>
                      ) : (
                        <div className="space-y-3.5">
                          {filteredOrders.map((order) => {
                            const pay = extractPaymentInfo(order.address);
                            const wallet = isWalletMethod(pay.method);
                            const isStockDeducted = deductedOrderIds.includes(
                              order._id
                            );
                            const currentInlineTrx =
                              inlineTrxInputs[order._id] || "";
                            const currentInlineResult =
                              inlineTrxStatus[order._id];

                            return (
                              <div
                                key={order._id}
                                className={`border rounded-2xl p-4 space-y-3 ${ui.subCardBg}`}
                              >
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                  <div className="space-y-1.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${getStatusBadgeStyle(
                                          order.status || "Pending",
                                          isDay
                                        )}`}
                                      >
                                        {order.status || "Pending"}
                                      </span>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleTogglePaymentVerified(order)
                                        }
                                        title="Click to toggle payment verification"
                                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border cursor-pointer ${
                                          order.paymentVerified
                                            ? isDay
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                              : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                            : wallet
                                            ? isDay
                                              ? "bg-amber-50 text-amber-700 border-amber-200"
                                              : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                                            : ui.secondaryBtn
                                        }`}
                                      >
                                        <CreditCard className="w-3 h-3" />
                                        {pay.method}
                                        {pay.trxId
                                          ? ` • ${pay.trxId}`
                                          : ""}{" "}
                                        •{" "}
                                        {order.paymentVerified
                                          ? "Verified"
                                          : "Unverified"}
                                      </button>

                                      {/* Inline TrxID Verification for Unverified Payments */}
                                      {!order.paymentVerified &&
                                        (wallet || Boolean(pay.trxId)) && (
                                          <div className="inline-flex flex-wrap items-center gap-1.5">
                                            <input
                                              type="text"
                                              value={currentInlineTrx}
                                              onChange={(e) => {
                                                const v = e.target.value;
                                                setInlineTrxInputs((prev) => ({
                                                  ...prev,
                                                  [order._id]: v,
                                                }));
                                                if (
                                                  inlineTrxStatus[order._id]
                                                ) {
                                                  setInlineTrxStatus(
                                                    (prev) => ({
                                                      ...prev,
                                                      [order._id]: undefined,
                                                    })
                                                  );
                                                }
                                              }}
                                              onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                  e.preventDefault();
                                                  void handleInlineVerifyOrderTrx(
                                                    order
                                                  );
                                                }
                                              }}
                                              placeholder="Enter TrxID..."
                                              className={`border rounded-lg px-2.5 py-0.5 text-[11px] font-mono outline-none w-36 ${ui.inputBg}`}
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                void handleInlineVerifyOrderTrx(
                                                  order
                                                )
                                              }
                                              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold cursor-pointer ${ui.primaryBtn}`}
                                            >
                                              Verify
                                            </button>
                                            {currentInlineResult ===
                                              "not_match" && (
                                              <span
                                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                                                  isDay
                                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                                    : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                                }`}
                                              >
                                                <AlertCircle className="w-3 h-3" />
                                                Mismatch
                                              </span>
                                            )}
                                          </div>
                                        )}

                                      {order.courierTrackingCode && (
                                        <span
                                          className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border ${ui.secondaryBtn}`}
                                        >
                                          {order.courierName || "Courier"}:{" "}
                                          {order.courierTrackingCode}
                                        </span>
                                      )}

                                      {isStockDeducted && (
                                        <span
                                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                                            isDay
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                              : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                          }`}
                                        >
                                          Stock Deducted
                                        </span>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCopyText(
                                            order._id,
                                            order._id,
                                            "Order ID copied"
                                          )
                                        }
                                        className={`inline-flex items-center gap-1 text-[11px] font-mono border px-2 py-0.5 rounded-md cursor-pointer ${ui.secondaryBtn}`}
                                        title="Copy Order ID"
                                      >
                                        <span>#{order._id.slice(-8)}</span>
                                        {copiedId === order._id ? (
                                          <Check className="w-3 h-3 text-emerald-500" />
                                        ) : (
                                          <Copy className="w-3 h-3" />
                                        )}
                                      </button>
                                    </div>

                                    <p
                                      className={`font-bold text-sm sm:text-base ${ui.textPrimary}`}
                                    >
                                      {order.customerName} —{" "}
                                      <span
                                        className={`font-mono ${ui.textSecondary}`}
                                      >
                                        {order.phone}
                                      </span>
                                    </p>

                                    <p
                                      className={`text-xs sm:text-sm break-words ${ui.textMuted}`}
                                    >
                                      {order.address}
                                    </p>

                                    <p
                                      className={`text-xs sm:text-sm ${ui.textSecondary}`}
                                    >
                                      <span
                                        className={`font-semibold ${ui.textMuted}`}
                                      >
                                        Items:
                                      </span>{" "}
                                      {order.items
                                        ?.map((i) => {
                                          const meta = [i.size, i.color]
                                            .filter(Boolean)
                                            .join(", ");
                                          return `${i.name}${
                                            meta ? ` (${meta})` : ""
                                          } ×${i.quantity}`;
                                        })
                                        .join(", ")}
                                    </p>

                                    <p
                                      className={`text-sm font-bold tabular-nums ${ui.textPrimary}`}
                                    >
                                      Total: ৳
                                      {Number(
                                        order.totalAmount
                                      ).toLocaleString()}
                                      {order.createdAt ? (
                                        <span
                                          className={`text-xs font-normal ml-2 ${ui.textMuted}`}
                                        >
                                          • {formatDateTimeBD(order.createdAt)}
                                        </span>
                                      ) : null}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap sm:flex-nowrap items-end gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setPackingSlipOrder(order)}
                                      className={`inline-flex items-center gap-1 border px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                    >
                                      <Printer className="w-3.5 h-3.5" />
                                      Packing Slip
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrder(order)}
                                      className={`inline-flex items-center gap-1 border px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Details
                                    </button>

                                    {adminRole === "admin" && (
                                      <button
                                        type="button"
                                        disabled={deletingOrderId === order._id}
                                        onClick={() =>
                                          handleDeleteOrder(order._id)
                                        }
                                        title="Delete order"
                                        className={`inline-flex items-center gap-1 border px-2.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                                          isDay
                                            ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                            : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                                        }`}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        {deletingOrderId === order._id
                                          ? "..."
                                          : "Delete"}
                                      </button>
                                    )}

                                    <div>
                                      <label
                                        className={`block text-[11px] font-medium mb-1 ${ui.textMuted}`}
                                      >
                                        Status
                                      </label>
                                      <select
                                        disabled={updatingOrderId === order._id}
                                        value={order.status || "Pending"}
                                        onChange={(e) =>
                                          handleStatusChange(
                                            order._id,
                                            e.target.value
                                          )
                                        }
                                        className={`border rounded-xl px-3 py-2 text-sm font-medium outline-none disabled:opacity-50 cursor-pointer ${ui.inputBg}`}
                                      >
                                        {ORDER_STATUSES.map((st) => (
                                          <option key={st} value={st}>
                                            {st}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

{/* COURIER CONTROL SECTION */}
{activeSection === "courier" && (
  <div className="space-y-4">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className={`p-3.5 sm:p-4 rounded-2xl border ${ui.cardBg}`}>
        <p className={`text-xs ${ui.textMuted}`}>Today&apos;s Pending</p>
        <p className={`text-xl font-bold mt-1 tabular-nums ${ui.textPrimary}`}>
          {todayPendingCount}
        </p>
      </div>

      <div className={`p-3.5 sm:p-4 rounded-2xl border ${ui.cardBg}`}>
        <p className={`text-xs ${ui.textMuted}`}>Booked Today</p>
        <p
          className={`text-xl font-bold mt-1 tabular-nums ${
            isDay ? "text-sky-700" : "text-sky-400"
          }`}
        >
          {bookedTodayCount}
        </p>
      </div>

      <div className={`p-3.5 sm:p-4 rounded-2xl border ${ui.cardBg}`}>
        <p className={`text-xs ${ui.textMuted}`}>In Transit COD (৳)</p>
        <p
          className={`text-xl font-bold mt-1 tabular-nums ${
            isDay ? "text-amber-700" : "text-amber-400"
          }`}
        >
          ৳{inTransitCodTotal.toLocaleString()}
        </p>
      </div>

      <div className={`p-3.5 sm:p-4 rounded-2xl border ${ui.cardBg}`}>
        <p className={`text-xs ${ui.textMuted}`}>Delivered Today</p>
        <p
          className={`text-xl font-bold mt-1 tabular-nums ${
            isDay ? "text-emerald-700" : "text-emerald-400"
          }`}
        >
          {deliveredTodayCount}
        </p>
      </div>
    </div>

    <div className={`p-4 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2
            className={`text-lg font-bold flex items-center gap-2 tabular-nums ${ui.textPrimary}`}
          >
            <Truck className="w-5 h-5" />
            Courier Dispatch ({filteredCourierOrders.length})
          </h2>
          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
            Book Steadfast or Pathao parcels or update tracking codes manually
            {lastCourierSyncAt ? ` • Last synced: ${lastCourierSyncAt}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSyncingCourier}
            onClick={handleSyncAllCourierStatus}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 min-h-[36px] ${ui.secondaryBtn}`}
          >
            {isSyncingCourier ? "Syncing..." : "Sync All Status"}
          </button>

          <div
            className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
          >
            <Search className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`} />
            <input
              type="text"
              placeholder="Tracking ID, phone, name..."
              value={courierSearch}
              onChange={(e) => setCourierSearch(e.target.value)}
              className={`bg-transparent text-xs outline-none w-36 sm:w-44 ${ui.textPrimary} ${
                isDay
                  ? "placeholder:text-slate-400"
                  : "placeholder:text-zinc-500"
              }`}
            />
          </div>

          <select
            value={courierPartnerFilter}
            onChange={(e) => setCourierPartnerFilter(e.target.value)}
            className={`border rounded-xl px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer min-h-[36px] ${ui.mutedInputBg}`}
          >
            <option value="All">All Couriers</option>
            <option value="Unassigned">Unassigned Only</option>
            {COURIER_PARTNERS.map((cp: string) => (
              <option key={cp} value={cp}>
                {cp}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {statusTabs.map((tab) => {
          const active = courierStatusTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setCourierStatusTab(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer transition shrink-0 min-h-[34px] ${
                active ? ui.primaryBtn : ui.secondaryBtn
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {courierFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 ${
            courierFeedback.type === "error"
              ? isDay
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-rose-950/50 border-rose-800 text-rose-300"
              : isDay
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-emerald-950/50 border-emerald-800 text-emerald-300"
          }`}
        >
          <span>{courierFeedback.message}</span>
          <button
            type="button"
            onClick={() => setCourierFeedback(null)}
            className="font-bold cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>
      )}

      <div
        className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${ui.subCardBg}`}
      >
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={toggleSelectAllVisible}
            className="w-4 h-4 rounded cursor-pointer"
          />
          <span>Select All ({selectedCourierIds.length} selected)</span>
        </label>

        {selectedCourierIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBulkProcessing}
              onClick={() => handleBulkBookCourier("SF", selectedCourierIds)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 min-h-[34px] ${
                isDay
                  ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                  : "bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-300 border-emerald-700/70"
              }`}
            >
              {isBulkProcessing ? "Processing..." : "Bulk Book SF"}
            </button>

            <button
              type="button"
              disabled={isBulkProcessing}
              onClick={() => handleBulkBookCourier("Pathao", selectedCourierIds)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 min-h-[34px] ${
                isDay
                  ? "bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300"
                  : "bg-rose-950/70 hover:bg-rose-900/70 text-rose-300 border-rose-700/70"
              }`}
            >
              {isBulkProcessing ? "Processing..." : "Bulk Book Pathao"}
            </button>

            <button
              type="button"
              disabled={isBulkProcessing}
              onClick={() => handleBulkPrintSlips(selectedCourierIds)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 min-h-[34px] ${ui.secondaryBtn}`}
            >
              <Printer className="w-3.5 h-3.5" />
              Bulk Print Labels
            </button>

            <select
              disabled={isBulkProcessing}
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                handleBulkUpdateCourierStatus(
                  e.target.value,
                  selectedCourierIds
                );
                e.target.value = "";
              }}
              className={`border rounded-xl px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer min-h-[34px] ${ui.inputBg}`}
            >
              <option value="" disabled>
                Bulk Status...
              </option>
              {[
                "Booked",
                "Picked Up",
                "In Transit",
                "Delivered",
                "Returned",
                "Cancelled",
              ].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {Array.isArray(bulkCourierResults) && bulkCourierResults.length > 0 && (
        <div className={`p-3 rounded-xl border space-y-1.5 text-xs ${ui.subCardBg}`}>
          <p className={`font-bold ${ui.textPrimary}`}>Bulk Operation Results:</p>
          <div className="max-h-36 overflow-y-auto space-y-1">
            {bulkCourierResults.map((res: any, idx: number) => (
              <div
                key={`${res.orderId || idx}-${idx}`}
                className="flex items-center justify-between gap-2 font-mono text-[11px]"
              >
                <span>#{String(res.orderId || "").slice(-6)}</span>
                <span
                  className={
                    res.ok
                      ? isDay
                        ? "text-emerald-700 font-semibold"
                        : "text-emerald-400 font-semibold"
                      : isDay
                        ? "text-rose-700 font-semibold"
                        : "text-rose-400 font-semibold"
                  }
                >
                  {res.ok
                    ? `Success${res.trackingId ? ` (${res.trackingId})` : ""}`
                    : `Failed: ${res.error || "Booking error"}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredCourierOrders.length === 0 ? (
        <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
          No courier parcels found.
        </p>
      ) : (
        <div className="space-y-3">
          {filteredCourierOrders.map((ord: any) => {
            const pay = extractPaymentInfo(ord.address);
            const codAmount = resolveOrderCod(ord);
            const cDraft = courierDrafts[ord._id] || {
              courierName:
                ord.courierName ||
                deliverySettings?.defaultCourier ||
                "Steadfast Courier",
              trackingCode: ord.courierTrackingCode || "",
            };

            const pendingReturnedCode = pendingTrackingByOrder[ord._id];
            const confirmedTrackingId =
              ord.courierTrackingCode || cDraft.trackingCode || "";
            const isBooked =
              Boolean(ord.courierTrackingCode) &&
              (ord.courierStatus === "Booked" ||
                ord.status === "Booked" ||
                ord.status === "Shipped" ||
                ord.courierStatus === "In Transit" ||
                ord.courierStatus === "Picked Up");
            const isBookingThis = bookingOrderId === ord._id;
            const isUpdatingThis = updatingOrderId === ord._id;
            const isExpanded = Boolean(expandedCourierCards[ord._id]);
            const trackLink = getCourierTrackingUrl(
              ord.courierName || cDraft.courierName,
              confirmedTrackingId
            );
            const history = getCustomerHistory(ord.phone);
            const cleanDigits = String(ord.phone || "").replace(/\D/g, "");
            const waPhone = cleanDigits.startsWith("88")
              ? cleanDigits
              : cleanDigits
                ? `88${cleanDigits}`
                : "";

            const itemSummary =
              Array.isArray(ord.items) && ord.items.length > 0
                ? ord.items
                    .map(
                      (it: any) =>
                        `${it.name || it.title || "Item"}${
                          it.size ? ` (${it.size})` : ""
                        }${it.color ? ` [${it.color}]` : ""} ×${it.quantity || 1}`
                    )
                    .join(", ")
                : ord.productName || "";

            return (
              <div
                key={ord._id}
                className={`border rounded-2xl p-3.5 sm:p-4 space-y-2.5 ${ui.subCardBg}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedCourierIds.includes(ord._id)}
                      onChange={() => toggleSelectOrder(ord._id)}
                      aria-label={`Select order ${ord._id}`}
                      className="w-4 h-4 mt-1 rounded cursor-pointer shrink-0"
                    />

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`font-mono text-xs font-bold ${ui.textSecondary}`}>
                          #{String(ord._id).slice(-6)}
                        </span>
                        {ord.createdAt && (
                          <span className={`text-[11px] ${ui.textMuted}`}>
                            • {new Date(ord.createdAt).toLocaleDateString()}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadgeStyle(
                            ord.courierStatus || ord.status || "Pending",
                            isDay
                          )}`}
                        >
                          {ord.courierStatus || ord.status || "Pending"}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border ${ui.secondaryBtn}`}
                        >
                          COD: ৳{codAmount.toLocaleString()}
                        </span>
                        {ord.courierName && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${ui.secondaryBtn}`}
                          >
                            {ord.courierName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={`text-sm font-bold ${ui.textPrimary}`}>
                          {ord.customerName}
                        </span>
                        <span className={`font-mono text-xs ${ui.textSecondary}`}>
                          {ord.phone}
                        </span>
                        {history ? (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border tabular-nums ${
                              Number(history.returnRate) >= 40
                                ? isDay
                                  ? "bg-rose-50 text-rose-800 border-rose-200"
                                  : "bg-rose-950/60 text-rose-300 border-rose-800"
                                : isDay
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                            }`}
                          >
                            {history.total} Ord | {history.delivered} Del |{" "}
                            {history.returned} Ret ({history.deliveryRate}% Del /{" "}
                            {history.returnRate}% Ret)
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md border ${ui.secondaryBtn}`}
                          >
                            No History Available
                          </span>
                        )}
                      </div>

                      {confirmedTrackingId && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                          <span className={ui.textMuted}>Tracking ID:</span>
                          <span className={`font-bold ${ui.textPrimary}`}>
                            {confirmedTrackingId}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyCourierText(
                                confirmedTrackingId,
                                "Tracking ID copied"
                              )
                            }
                            className={`px-2 py-0.5 rounded border text-[10px] font-sans font-semibold cursor-pointer ${ui.secondaryBtn}`}
                          >
                            Copy ID
                          </button>
                        </div>
                      )}

                      {pendingReturnedCode && (
                        <div
                          className={`mt-1.5 p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                            isDay
                              ? "bg-amber-50 border-amber-300 text-amber-900"
                              : "bg-amber-950/50 border-amber-700 text-amber-200"
                          }`}
                        >
                          <span className="font-mono">
                            Returned Tracking ID: <strong>{pendingReturnedCode}</strong>
                          </span>
                          <button
                            type="button"
                            disabled={isUpdatingThis}
                            onClick={() =>
                              handleApplyReturnedTracking(
                                ord,
                                pendingReturnedCode
                              )
                            }
                            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                          >
                            {isUpdatingThis ? "Applying..." : "Apply"}
                          </button>
                        </div>
                      )}

                      {isExpanded && (
                        <div className={`pt-1.5 space-y-1 text-xs ${ui.textMuted}`}>
                          <p>
                            <strong className={ui.textSecondary}>Address:</strong>{" "}
                            {pay?.cleanStreet || ord.address}
                          </p>
                          {itemSummary && (
                            <p>
                              <strong className={ui.textSecondary}>Items:</strong>{" "}
                              {itemSummary}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {!isBooked && (
                      <>
                        <button
                          type="button"
                          disabled={isBookingThis || isUpdatingThis || isBooked}
                          onClick={() => handleBookCourierParcel(ord, "SF")}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 min-h-[34px] ${
                            isDay
                              ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                              : "bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-300 border-emerald-700/70"
                          }`}
                        >
                          <Truck className="w-3.5 h-3.5" />
                          {isBookingThis ? "Booking..." : "Book SF"}
                        </button>

                        <button
                          type="button"
                          disabled={isBookingThis || isUpdatingThis || isBooked}
                          onClick={() => handleBookCourierParcel(ord, "Pathao")}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 min-h-[34px] ${
                            isDay
                              ? "bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300"
                              : "bg-rose-950/70 hover:bg-rose-900/70 text-rose-300 border-rose-700/70"
                          }`}
                        >
                          <Truck className="w-3.5 h-3.5" />
                          {isBookingThis ? "Booking..." : "Book Pathao"}
                        </button>
                      </>
                    )}

                    {ord.phone && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyCourierText(ord.phone, "Phone copied")
                          }
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer min-h-[34px] ${ui.secondaryBtn}`}
                        >
                          Copy Phone
                        </button>

                        <a
                          href={`tel:${cleanDigits}`}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center min-h-[34px] ${ui.secondaryBtn}`}
                        >
                          Call
                        </a>

                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center min-h-[34px] ${ui.secondaryBtn}`}
                          >
                            WhatsApp
                          </a>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setPackingSlipOrder(ord)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer min-h-[34px] ${ui.secondaryBtn}`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Slip
                    </button>

                    {trackLink && (
                      <a
                        href={trackLink}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold min-h-[34px] ${ui.secondaryBtn}`}
                      >
                        Track
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCourierCards(
                          (prev: Record<string, boolean>) => ({
                            ...prev,
                            [ord._id]: !prev[ord._id],
                          })
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer min-h-[34px] ${ui.secondaryBtn}`}
                    >
                      {isExpanded ? "Less" : "More"}
                    </button>
                  </div>
                </div>

                {!isBooked && (
                  <div
                    className={`pt-2.5 border-t grid grid-cols-1 sm:grid-cols-12 gap-2 items-center ${ui.divider}`}
                  >
                    <div className="sm:col-span-3">
                      <select
                        value={cDraft.courierName}
                        onChange={(e) =>
                          setCourierDrafts((prev: any) => ({
                            ...prev,
                            [ord._id]: {
                              ...cDraft,
                              courierName: e.target.value,
                            },
                          }))
                        }
                        className={`w-full border rounded-xl px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer ${ui.inputBg}`}
                      >
                        {COURIER_PARTNERS.map((cp: string) => (
                          <option key={cp} value={cp}>
                            {cp}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        placeholder="Tracking / consignment code"
                        value={cDraft.trackingCode}
                        onChange={(e) =>
                          setCourierDrafts((prev: any) => ({
                            ...prev,
                            [ord._id]: {
                              ...cDraft,
                              trackingCode: e.target.value,
                            },
                          }))
                        }
                        className={`w-full border rounded-xl px-3 py-2 text-xs font-mono outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <select
                        value={ord.status || "Pending"}
                        onChange={(e) =>
                          handleSaveCourierTracking(ord, e.target.value)
                        }
                        className={`w-full border rounded-xl px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer ${ui.inputBg}`}
                      >
                        {ORDER_STATUSES.map((st: string) => (
                          <option key={st} value={st}>
                            Status: {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        disabled={isUpdatingThis || isBookingThis}
                        onClick={() => handleSaveCourierTracking(ord)}
                        className={`w-full py-2 px-3 rounded-xl text-xs cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                      >
                        {isUpdatingThis ? "Saving..." : "Dispatch"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
)}

{/* PRODUCTS SECTION */}
{activeSection === "products" && (
  <div className="space-y-5">
    {/* Flash Sale & Discount Manager */}
    <div
      className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ui.cardBg}`}
    >
      <div>
        <h3
          className={`text-sm sm:text-base font-bold ${ui.textPrimary}`}
        >
          Flash Sale Discount
        </h3>
        <p className={`text-xs ${ui.textMuted}`}>
          Set a discount percentage and apply to store products
        </p>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={75}
          value={flashDiscountInput}
          onChange={(e) =>
            setFlashDiscountInput(e.target.value)
          }
          className={`w-20 border rounded-xl px-3 py-2 text-xs font-bold tabular-nums outline-none ${ui.inputBg}`}
        />
        <span className={`text-xs font-bold ${ui.textMuted}`}>
          % OFF
        </span>
        <button
          type="button"
          onClick={handleApplyFlashSaleToAll}
          className={`px-3.5 py-2 rounded-xl text-xs cursor-pointer ${ui.primaryBtn}`}
        >
          Apply Flash Sale
        </button>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Add New Product Form */}
      <form
        onSubmit={handleAddProduct}
        className={`lg:col-span-5 p-5 sm:p-6 rounded-2xl border space-y-4 h-fit ${ui.cardBg}`}
      >
        <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
          Add Product
        </h2>

        <div>
          <label
            className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
          >
            Product Name *
          </label>
          <input
            type="text"
            placeholder="e.g. Premium Cuban Shirt"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Category *
            </label>
            <select
              value={subCategory}
              onChange={(e) =>
                handleSubCategoryChange(e.target.value)
              }
              className={`w-full border rounded-xl px-3 py-2.5 text-sm font-medium outline-none cursor-pointer ${ui.inputBg}`}
            >
              {STORE_SUBCATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Stock *
            </label>
            <input
              type="number"
              min="0"
              placeholder="10"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className={`w-full border rounded-xl px-3 py-2.5 text-sm outline-none ${ui.inputBg}`}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Buying Price (৳) *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="850"
              value={buyingPrice}
              onChange={(e) => setBuyingPrice(e.target.value)}
              className={`w-full border rounded-xl px-3 py-2.5 text-sm outline-none ${ui.inputBg}`}
              required
            />
          </div>
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Selling Price (৳) *
            </label>
            <input
              type="number"
              min="1"
              placeholder="1290"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={`w-full border rounded-xl px-3 py-2.5 text-sm outline-none ${ui.inputBg}`}
              required
            />
          </div>
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Old Price (৳)
            </label>
            <input
              type="number"
              min="1"
              placeholder="1590"
              value={oldPrice}
              onChange={(e) => setOldPrice(e.target.value)}
              className={`w-full border rounded-xl px-3 py-2.5 text-sm outline-none ${ui.inputBg}`}
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              className={`block text-xs font-medium ${ui.textSecondary}`}
            >
              Images ({previewAddImages.length} selected) *
            </label>
            {previewAddImages.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllAddImages}
                className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>

          <label
            className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-4 cursor-pointer ${
              isDay
                ? "border-slate-300 bg-slate-50/70 hover:bg-slate-100/80"
                : "border-zinc-700/80 bg-[#181B21]/70 hover:bg-[#1E222A]"
            }`}
          >
            <Upload
              className={`w-5 h-5 mb-1.5 ${ui.textMuted}`}
            />
            <span
              className={`text-xs font-semibold ${ui.textSecondary}`}
            >
              {processingImage
                ? "Processing images..."
                : "Select one or more photos from device"}
            </span>
            <span
              className={`text-[11px] mt-0.5 ${ui.textMuted}`}
            >
              JPG, PNG, WEBP • First image is used as main
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) =>
                handleMultipleFilesChange(e, "add")
              }
              className="hidden"
            />
          </label>

          <div className="flex items-center gap-2">
            <div
              className={`flex items-center border rounded-xl px-3 py-2 flex-1 ${ui.inputBg}`}
            >
              <Link2
                className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`}
              />
              <input
                type="text"
                placeholder="Paste image URL(s)..."
                value={imageUrlInput}
                onChange={(e) =>
                  setImageUrlInput(e.target.value)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddImageUrl("add");
                  }
                }}
                className={`bg-transparent text-xs outline-none w-full ${ui.textPrimary} ${
                  isDay
                    ? "placeholder:text-slate-400"
                    : "placeholder:text-zinc-500"
                }`}
              />
            </div>
            <button
              type="button"
              onClick={() => handleAddImageUrl("add")}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${ui.secondaryBtn}`}
            >
              + Add URL
            </button>
          </div>

          {previewAddImages.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {previewAddImages.map((imgSrc, idx) => (
                <div
                  key={`${idx}-${imgSrc.slice(0, 24)}`}
                  className={`relative group border rounded-xl overflow-hidden aspect-square ${ui.mutedInputBg}`}
                >
                  <img
                    src={imgSrc}
                    alt={`Preview ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-1.5 left-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                      idx === 0
                        ? "bg-emerald-600 text-white"
                        : "bg-black/75 text-zinc-200"
                    }`}
                  >
                    {idx === 0 ? "Main" : `#${idx + 1}`}
                  </span>

                  <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleMakePrimaryImage(idx, "add")
                        }
                        className="text-[10px] font-semibold bg-black/80 text-white px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Set Main
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveImageAt(idx, "add")
                      }
                      aria-label="Remove image"
                      className="p-1 rounded bg-rose-600 text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Badge
            </label>
            <input
              type="text"
              placeholder="e.g. Hot Deal"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
            />
          </div>

          {category === "fashion" &&
          isGarmentOrFootwearWithSizes(subCategory) ? (
            <div>
              <label
                className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
              >
                {isFootwearSubCategory(subCategory)
                  ? "Shoe Sizes"
                  : "Sizes"}
              </label>
              <input
                type="text"
                placeholder={
                  isFootwearSubCategory(subCategory)
                    ? "40, 41, 42, 43"
                    : "S, M, L, XL"
                }
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
              />
            </div>
          ) : (
            <div>
              <label
                className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
              >
                Flash Sale Ends At
              </label>
              <input
                type="datetime-local"
                value={flashSaleEndsAt}
                onChange={(e) =>
                  setFlashSaleEndsAt(e.target.value)
                }
                className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              className={`text-xs font-medium flex items-center gap-1 ${ui.textSecondary}`}
            >
              <Palette className="w-3.5 h-3.5" />
              Colors (Optional)
            </label>
            <span className={`text-[11px] ${ui.textMuted}`}>
              Quick add:
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  setColorsText((prev) =>
                    appendPresetToText(prev, preset)
                  )
                }
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${ui.secondaryBtn}`}
              >
                + {preset}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Black, White, Midnight Blue"
            value={colorsText}
            onChange={(e) => setColorsText(e.target.value)}
            className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Variant Stock
            </label>
            <input
              type="text"
              placeholder="M:5, L:8, Black:4"
              value={variantStockText}
              onChange={(e) =>
                setVariantStockText(e.target.value)
              }
              className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={flashSaleEnabled}
                onChange={(e) =>
                  setFlashSaleEnabled(e.target.checked)
                }
                className="rounded"
              />
              <span className={ui.textPrimary}>
                Enable Flash Sale
              </span>
            </label>
          </div>
        </div>

        {category === "gadget" && (
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Key Specs
            </label>
            <input
              type="text"
              placeholder="e.g. ENC + 40H Battery + Type-C"
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
            />
          </div>
        )}

        <div>
          <label
            className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
          >
            Description
          </label>
          <textarea
            rows={2}
            placeholder="Short product details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
          />
        </div>

        <button
          type="submit"
          disabled={creatingProduct || processingImage}
          className={`w-full py-3 rounded-xl text-sm cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
        >
          {creatingProduct
            ? "Saving..."
            : `Add Product (${
                previewAddImages.length || 0
              } Photos)`}
        </button>
      </form>

      {/* Products List */}
      <div
        className={`lg:col-span-7 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2
            className={`text-lg font-bold tabular-nums ${ui.textPrimary}`}
          >
            Products ({filteredProducts.length})
          </h2>

          <div className="flex flex-col sm:flex-row gap-2">
            <div
              className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
            >
              <Search
                className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`}
              />
              <input
                type="text"
                placeholder="Search product..."
                value={productSearch}
                onChange={(e) =>
                  setProductSearch(e.target.value)
                }
                className={`bg-transparent text-xs sm:text-sm outline-none w-full sm:w-40 ${ui.textPrimary} ${
                  isDay
                    ? "placeholder:text-slate-400"
                    : "placeholder:text-zinc-500"
                }`}
              />
            </div>

            <select
              value={productCatFilter}
              onChange={(e) =>
                setProductCatFilter(e.target.value)
              }
              className={`border rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium outline-none cursor-pointer ${ui.mutedInputBg}`}
            >
              <option value="all">All Categories</option>
              {STORE_SUBCATEGORIES.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadingData && products.length === 0 ? (
          <p
            className={`text-sm py-6 text-center ${ui.textMuted}`}
          >
            Loading products...
          </p>
        ) : filteredProducts.length === 0 ? (
          <p
            className={`text-sm py-6 text-center ${ui.textMuted}`}
          >
            No products found.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((prod) => {
              const currentStock =
                typeof prod.stock === "number" ? prod.stock : 10;
              const isLow = currentStock <= 3;
              const displaySub = normalizeSubCategoryLabel(
                prod.subCategory,
                prod.category
              );
              const allImgs = collectProductImages(prod);

              return (
                <div
                  key={prod._id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border rounded-2xl p-3.5 ${ui.subCardBg}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative shrink-0">
                      <img
                        src={prod.image}
                        alt={prod.name}
                        className={`w-14 h-14 rounded-xl object-cover border ${ui.divider}`}
                      />
                      {allImgs.length > 1 && (
                        <span
                          className={`absolute -bottom-1.5 -right-1.5 inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-md border shadow-2xs ${ui.secondaryBtn}`}
                        >
                          <Images className="w-2.5 h-2.5" />
                          {allImgs.length}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`font-bold text-sm truncate ${ui.textPrimary}`}
                      >
                        {prod.name}
                      </p>
                      <p
                        className={`text-xs truncate tabular-nums ${ui.textMuted}`}
                      >
                        {displaySub} •{" "}
                        <span
                          className={`font-bold ${ui.textPrimary}`}
                        >
                          ৳
                          {Number(
                            prod.price
                          ).toLocaleString()}
                        </span>
                        {prod.oldPrice &&
                        prod.oldPrice > prod.price ? (
                          <span className="line-through ml-1.5 text-[11px] opacity-70">
                            ৳
                            {Number(
                              prod.oldPrice
                            ).toLocaleString()}
                          </span>
                        ) : null}
                        {typeof prod.buyingPrice === "number" &&
                        prod.buyingPrice > 0 ? (
                          <span className="ml-2 text-[11px] opacity-80">
                            (Buy: ৳{Number(prod.buyingPrice).toLocaleString()})
                          </span>
                        ) : null}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span
                          className={`text-[10px] font-semibold tabular-nums px-2 py-0.5 rounded-md border ${
                            isLow
                              ? isDay
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                              : isDay
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                          }`}
                        >
                          Stock: {currentStock}
                          {isLow ? " (Low)" : ""}
                        </span>
                        {prod.flashSale?.enabled && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md border border-amber-500/40 text-amber-300 bg-amber-950/50">
                            Flash Sale
                          </span>
                        )}
                        {prod.colors &&
                          prod.colors.length > 0 && (
                            <span
                              className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${ui.secondaryBtn}`}
                            >
                              {prod.colors.join(", ")}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={
                        stockUpdatingId === prod._id ||
                        currentStock <= 0
                      }
                      onClick={() =>
                        handleQuickStockChange(prod, -1)
                      }
                      title="Decrease stock by 1"
                      className={`p-2 rounded-xl border disabled:opacity-40 cursor-pointer ${ui.secondaryBtn}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={stockUpdatingId === prod._id}
                      onClick={() =>
                        handleQuickStockChange(prod, 1)
                      }
                      title="Increase stock by 1"
                      className={`p-2 rounded-xl border disabled:opacity-40 cursor-pointer ${ui.secondaryBtn}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(prod)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingProductId === prod._id}
                      onClick={() => handleDeleteProduct(prod._id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                        isDay
                          ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                          : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                      }`}
                    >
                      {deletingProductId === prod._id
                        ? "..."
                        : "Delete"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  </div>
)}

{/* COUPONS & STOREFRONT SYNC SECTION */}

{activeSection === "coupons" && (

<div className="space-y-6">

<div

className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${ui.cardBg}`}

>

<div className="space-y-1">

<div className="flex items-center gap-2">

<Sparkles className="w-4 h-4 text-emerald-400" />

<h2

className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}

>

Live Storefront &amp; Coupon Sync Engine

</h2>

<span

className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}

>

v{deliverySettings.syncVersion || 1}

</span>

</div>

<p className={`text-xs ${ui.textMuted}`}>

মেইন ওয়েবসাইট (

<span className="font-mono">

maveron-store.vercel.app

</span>

)-এর চেকআউট কুপন, ডেলিভারি চার্জ, ওয়ালেট নম্বর ও থিম প্রিসেট রিয়েল-টাইমে সিঙ্ক করুন।

{deliverySettings.lastSyncedAt

? ` • Last sync: ${formatDateTimeBD(

deliverySettings.lastSyncedAt

)}`

: ""}

</p>

</div>



<div className="flex flex-wrap items-center gap-2 shrink-0">

<button

type="button"

onClick={() => void handleManualStorefrontSync()}

disabled={syncingStorefront}

className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}

>

<Radio

className={`w-3.5 h-3.5 ${

syncingStorefront ? "animate-spin" : ""

}`}

/>

{syncingStorefront

? "Syncing Store..."

: "Sync All to Storefront"}

</button>

</div>

</div>



<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

{/* Create Coupon Form */}

<form

onSubmit={handleCreateCoupon}

className={`lg:col-span-5 p-5 sm:p-6 rounded-2xl border space-y-4 h-fit ${ui.cardBg}`}

>

<h3

className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}

>

<Tag className="w-4 h-4" />

Create Promo Coupon

</h3>



<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Coupon Code *

</label>

<input

type="text"

placeholder="e.g. EID20"

value={couponCodeInput}

onChange={(e) =>

setCouponCodeInput(e.target.value.toUpperCase())

}

className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase outline-none ${ui.inputBg}`}

required

/>

</div>



<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Discount Type

</label>

<select

value={couponTypeInput}

onChange={(e) =>

setCouponTypeInput(

e.target.value === "fixed"

? "fixed"

: "percent"

)

}

className={`w-full border rounded-xl px-3 py-2.5 text-sm font-medium outline-none cursor-pointer ${ui.inputBg}`}

>

<option value="percent">Percentage (%)</option>

<option value="fixed">Fixed Amount (৳)</option>

</select>

</div>

</div>



<div className="grid grid-cols-2 gap-3">

<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

{couponTypeInput === "percent"

? "Discount (%)"

: "Discount (৳)"}{" "}

*

</label>

<input

type="number"

min={1}

max={couponTypeInput === "percent" ? 90 : 50000}

value={couponValueInput}

onChange={(e) =>

setCouponValueInput(e.target.value)

}

className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}

required

/>

</div>



<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Min Order (৳)

</label>

<input

type="number"

min={0}

value={couponMinOrderInput}

onChange={(e) =>

setCouponMinOrderInput(e.target.value)

}

className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}

/>

</div>

</div>



<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Max Cap (৳, Optional)

</label>

<input

type="number"

min={0}

placeholder="e.g. 500"

value={couponMaxDiscountInput}

onChange={(e) =>

setCouponMaxDiscountInput(e.target.value)

}

className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}

/>

</div>



<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Expiry Date (Optional)

</label>

<input

type="date"

value={couponExpiresAtInput}

onChange={(e) =>

setCouponExpiresAtInput(e.target.value)

}

className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}

/>

</div>

</div>



<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Usage Limit (Optional)

</label>

<input

type="number"

min={1}

placeholder="e.g. 100 (leave blank for unlimited)"

value={couponUsageLimitInput}

onChange={(e) =>

setCouponUsageLimitInput(e.target.value)

}

className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}

/>

</div>



<div>

<label

className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}

>

Offer Note / Description

</label>

<input

type="text"

placeholder="e.g. Special discount for regular shoppers"

value={couponDescInput}

onChange={(e) => setCouponDescInput(e.target.value)}

className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}

/>

</div>



<button

type="submit"

disabled={savingCoupon}

className={`w-full py-3 rounded-xl text-sm cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}

>

{savingCoupon

? "Saving to DB..."

: "Create & Sync Coupon"}

</button>

</form>



{/* Coupons List */}

<div

className={`lg:col-span-7 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}

>

<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

<h3

className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}

>

Promo Coupons ({filteredCoupons.length})

</h3>

<div

className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}

>

<Search

className={`w-4 h-4 mr-2 ${ui.textMuted}`}

/>

<input

type="text"

placeholder="Search coupon code..."

value={couponSearch}

onChange={(e) => setCouponSearch(e.target.value)}

className={`bg-transparent text-xs sm:text-sm outline-none w-full sm:w-44 ${ui.textPrimary}`}

/>

</div>

</div>



{filteredCoupons.length === 0 ? (

<p

className={`text-sm py-8 text-center ${ui.textMuted}`}

>

কোনো কুপন পাওয়া যায়নি।

</p>

) : (

<div className="space-y-3">

{filteredCoupons.map((cpn) => (

<div

key={cpn.id}

className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ui.subCardBg}`}

>

<div className="space-y-1 min-w-0">

<div className="flex flex-wrap items-center gap-2">

<span

className={`font-mono text-sm font-bold px-2.5 py-0.5 rounded-lg border ${ui.secondaryBtn}`}

>

{cpn.code}

</span>

<span

className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${

cpn.active

? isDay

? "bg-emerald-50 text-emerald-700 border-emerald-200"

: "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"

: isDay

? "bg-slate-100 text-slate-600 border-slate-300"

: "bg-zinc-900 text-zinc-400 border-zinc-700"

}`}

>

{cpn.active ? "Active on Store" : "Paused"}

</span>

<span

className={`text-xs font-bold ${ui.textPrimary}`}

>

{cpn.type === "percent"

? `${cpn.value}% OFF`

: `৳${cpn.value} OFF`}

</span>

</div>



<p className={`text-xs ${ui.textMuted}`}>

Min Order: ৳

{cpn.minOrderAmount.toLocaleString()}

{cpn.maxDiscount

? ` • Max Cap: ৳${cpn.maxDiscount}`

: ""}

{cpn.usageLimit

? ` • Used: ${

cpn.usedCount || 0

}/${cpn.usageLimit}`

: ` • Used: ${cpn.usedCount || 0}`}

{cpn.expiresAt

? ` • Exp: ${cpn.expiresAt}`

: ""}

</p>

{cpn.description && (

<p

className={`text-xs ${ui.textSecondary}`}

>

{cpn.description}

</p>

)}

</div>



<div className="flex items-center gap-2 shrink-0">

<button

type="button"

onClick={() =>

handleCopyText(

cpn.code,

`cpn-${cpn.id}`,

"কুপন কোড কপি করা হয়েছে"

)

}

className={`p-2 rounded-xl border cursor-pointer ${ui.secondaryBtn}`}

title="Copy code"

>

{copiedId === `cpn-${cpn.id}` ? (

<Check className="w-3.5 h-3.5 text-emerald-400" />

) : (

<Copy className="w-3.5 h-3.5" />

)}

</button>



<button

type="button"

onClick={() =>

void handleToggleCouponActive(cpn.id)

}

className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}

>

{cpn.active ? "Pause" : "Activate"}

</button>



<button

type="button"

onClick={() =>

void handleDeleteCoupon(cpn.id)

}

className={`p-2 rounded-xl border cursor-pointer ${

isDay

? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"

: "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"

}`}

title="Delete coupon"

>

<Trash2 className="w-3.5 h-3.5" />

</button>

</div>

</div>

))}

</div>

)}

</div>

</div>

</div>

)}

            {/* CUSTOMERS SECTION */}
                {activeSection === "customers" && (
                  <div
                    className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2
                          className={`text-lg font-bold tabular-nums ${ui.textPrimary}`}
                        >
                          Customers ({customersList.length})
                        </h2>
                        <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                          Click any customer row to inspect order history and
                          total spend
                        </p>
                      </div>
                    </div>

                    {customersList.length === 0 ? (
                      <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                        No customer records available yet.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr
                              className={`border-b ${ui.divider} ${ui.textMuted}`}
                            >
                              <th className="py-2.5 px-3 font-semibold">
                                Customer
                              </th>
                              <th className="py-2.5 px-3 font-semibold">
                                Phone
                              </th>
                              <th className="py-2.5 px-3 font-semibold">
                                Address
                              </th>
                              <th className="py-2.5 px-3 font-semibold text-center">
                                Orders
                              </th>
                              <th className="py-2.5 px-3 font-semibold text-right">
                                Total Spent
                              </th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y ${ui.divider}`}>
                            {customersList.map((cust) => (
                              <tr
                                key={cust.phone || cust.name}
                                onClick={() => {
                                  if (cust.phone) {
                                    setSelectedCustomerPhone(cust.phone);
                                  }
                                }}
                                title="Click to view order history"
                                className={`cursor-pointer ${ui.hoverRow}`}
                              >
                                <td
                                  className={`py-3 px-3 font-semibold ${ui.textPrimary}`}
                                >
                                  {cust.name}
                                </td>
                                <td
                                  className={`py-3 px-3 font-mono text-xs ${ui.textSecondary}`}
                                >
                                  {cust.phone || "—"}
                                </td>
                                <td
                                  className={`py-3 px-3 text-xs max-w-xs truncate ${ui.textMuted}`}
                                >
                                  {cust.address || "—"}
                                </td>
                                <td
                                  className={`py-3 px-3 text-center font-semibold tabular-nums ${ui.textSecondary}`}
                                >
                                  {cust.orderCount}
                                </td>
                                <td
                                  className={`py-3 px-3 font-bold text-right tabular-nums ${ui.textPrimary}`}
                                >
                                  ৳{Number(cust.totalSpent || 0).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

{/* USERS ACTIVITY SECTION */}
{activeSection === "users" && (() => {
  const providers = Array.from(
    new Set(
      filteredLoggedInUsers
        .map((u) => String(u.provider || "").trim())
        .filter(Boolean)
    )
  );

  const visibleUsers = filteredLoggedInUsers.filter((usr) => {
    const matchesProvider =
      providerFilter === "all" ||
      String(usr.provider || "").toLowerCase() === providerFilter.toLowerCase();

    const q = userSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(usr.name || "").toLowerCase().includes(q) ||
      String(usr.email || "").toLowerCase().includes(q);

    return matchesProvider && matchesSearch;
  });

  return (
    <div className={`p-4 sm:p-5 rounded-xl border space-y-4 min-w-0 overflow-hidden ${ui.cardBg}`}>
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
        <div>
          <div className="flex items-center gap-2">
            <h2
              className={`text-base sm:text-lg font-bold tabular-nums ${ui.textPrimary}`}
            >
              Store Users
            </h2>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-md border tabular-nums ${ui.secondaryBtn}`}
            >
              {visibleUsers.length} / {filteredLoggedInUsers.length}
            </span>
          </div>
          <p className={`text-xs mt-0.5 break-words ${ui.textMuted}`}>
            Select a row to inspect account profile, session info, and recent
            store activity
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto min-w-0">
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search name or email..."
          className={`px-3 py-2 sm:py-1.5 rounded-lg border text-xs outline-none w-full sm:w-56 min-w-0 ${
  ui.inputBg ?? ui.cardBg
} ${ui.textPrimary} ${ui.divider}`}
          />

          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            aria-label="Filter by provider"
           className={`px-2.5 py-2 sm:py-1.5 rounded-lg border text-xs font-medium outline-none cursor-pointer min-h-[38px] sm:min-h-0 w-full sm:w-auto min-w-0 ${
  ui.inputBg ?? ui.cardBg
} ${ui.textPrimary} ${ui.divider}`}
          >
            <option value="all">All Providers</option>
            {providers.map((prov) => (
              <option key={prov} value={prov}>
                {prov.toUpperCase()}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadLoggedInUsers()}
           className={`inline-flex items-center justify-center gap-1.5 border px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-[38px] sm:min-h-0 shrink-0 w-full sm:w-auto ${ui.secondaryBtn}`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      {visibleUsers.length === 0 ? (
        <div className={`py-8 text-center border rounded-xl ${ui.divider}`}>
          <p className={`text-xs sm:text-sm font-medium ${ui.textMuted}`}>
            No matching store users found.
          </p>
          {(userSearch || providerFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setUserSearch("");
                setProviderFilter("all");
              }}
              className={`mt-2 inline-flex items-center justify-center gap-1.5 border px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-[38px] sm:min-h-0 shrink-0 w-full sm:w-auto ${ui.secondaryBtn}`}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
       <div className={`overflow-x-auto border rounded-xl min-w-0 max-w-full ${ui.divider}`}>
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead>
              <tr
                className={`border-b uppercase tracking-wider text-[11px] ${ui.divider} ${ui.textMuted}`}
              >
               <th className="py-2.5 px-3 font-semibold whitespace-nowrap">User</th>
<th className="py-2.5 px-3 font-semibold whitespace-nowrap">Email</th>
<th className="py-2.5 px-3 font-semibold whitespace-nowrap">Auth Provider</th>
<th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
<th className="py-2.5 px-3 font-semibold whitespace-nowrap">Last Activity</th>
<th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
           <tbody className={`divide-y min-w-0 ${ui.divider}`}>
              {visibleUsers.map((usr) => {
                const isBlocked = Boolean(
                  (usr as { isBlocked?: boolean; blocked?: boolean }).isBlocked ||
                    (usr as { isBlocked?: boolean; blocked?: boolean }).blocked
                );

                return (
                  <tr
                    key={usr.email}
                    onClick={() => setSelectedUserActivity(usr)}
                    className={`cursor-pointer transition-colors ${ui.hoverRow}`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center text-[11px] font-bold shrink-0 ${ui.secondaryBtn} ${ui.textPrimary}`}
                        >
                          {String(usr.name || usr.email || "U")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                        <span
                          className={`font-semibold truncate max-w-[160px] ${ui.textPrimary}`}
                        >
                          {usr.name || "Unnamed User"}
                        </span>
                      </div>
                    </td>

                    <td
                      className={`py-2.5 px-3 font-mono text-[11px] ${ui.textSecondary}`}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <span>{usr.email}</span>
                        <button
                          type="button"
                          title="Copy email"
                          onClick={(e) => {
                            e.stopPropagation();
                            void navigator.clipboard?.writeText(usr.email);
                          }}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-sans font-medium cursor-pointer ${ui.secondaryBtn}`}
                        >
                          Copy
                        </button>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md border ${ui.secondaryBtn}`}
                      >
                        {usr.provider || "email"}
                      </span>
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md border ${
                          isBlocked
                            ? isDay
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-rose-950/60 text-rose-300 border-rose-800/60"
                            : isDay
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-emerald-950/60 text-emerald-300 border-emerald-800/60"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isBlocked ? "bg-rose-500" : "bg-emerald-500"
                          }`}
                        />
                        {isBlocked ? "Restricted" : "Active"}
                      </span>
                    </td>

                    <td
                      className={`py-2.5 px-3 text-[11px] tabular-nums whitespace-nowrap ${ui.textMuted}`}
                    >
                      {usr.lastActiveAt
                        ? formatDateTimeBD(usr.lastActiveAt)
                        : "Active session"}
                    </td>

                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedUserActivity(usr)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${ui.secondaryBtn}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Remove user "${usr.email}" from local user list?`
                              )
                            ) {
                              void handleDeleteLocalUser(usr);
                            }
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            isDay
                              ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                              : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
})()}

                {/* SUBSCRIBERS + COMPANY EMAIL COMPOSER SECTION */}
                {activeSection === "subscribers" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={handleSendCompanyMailToSubscribers}
                      className={`lg:col-span-5 p-5 sm:p-6 rounded-2xl border space-y-4 h-fit ${ui.cardBg}`}
                    >
                      <div>
                        <h2
                          className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                        >
                          <Send className="w-4 h-4" />
                          Company Mail Broadcast
                        </h2>
                        <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                          From:{" "}
                          <strong className={ui.textSecondary}>
                            {deliverySettings.supportEmail || SUPPORT_EMAIL}
                          </strong>{" "}
                          (
                          {mailRecipients.length > 0
                            ? `${mailRecipients.length} selected`
                            : `All ${filteredSubscribers.length} subscribers`}
                          )
                        </p>
                      </div>

                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                        >
                          Subject *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. New Drop & Exclusive Offer from MAVÉRON"
                          value={mailSubject}
                          onChange={(e) => setMailSubject(e.target.value)}
                          className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                          required
                        />
                      </div>

                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                        >
                          Message Body *
                        </label>
                        <textarea
                          rows={5}
                          placeholder="Write your newsletter or promotional message..."
                          value={mailBody}
                          onChange={(e) => setMailBody(e.target.value)}
                          className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                          required
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {mailRecipients.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setMailRecipients([])}
                            className="text-xs font-semibold text-rose-400 hover:underline cursor-pointer"
                          >
                            Clear Selection ({mailRecipients.length})
                          </button>
                        ) : (
                          <span className={`text-xs ${ui.textMuted}`}>
                            Tip: Select specific emails on right or send to all
                          </span>
                        )}

                        <button
                          type="submit"
                          disabled={sendingMail}
                          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {sendingMail ? "Sending..." : "Send Company Mail"}
                        </button>
                      </div>
                    </form>

                    <div
                      className={`lg:col-span-7 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                    >
                      <div className="flex items-center justify-between">
                        <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                          Newsletter Subscribers ({filteredSubscribers.length})
                        </h2>
                        {filteredSubscribers.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMailRecipients(
                                mailRecipients.length ===
                                  filteredSubscribers.length
                                  ? []
                                  : filteredSubscribers.map((s) => s.email)
                              )
                            }
                            className={`text-xs font-semibold px-3 py-1.5 rounded-xl border cursor-pointer ${ui.secondaryBtn}`}
                          >
                            {mailRecipients.length ===
                            filteredSubscribers.length
                              ? "Unselect All"
                              : "Select All"}
                          </button>
                        )}
                      </div>

                      {filteredSubscribers.length === 0 ? (
                        <p
                          className={`text-sm py-6 text-center ${ui.textMuted}`}
                        >
                          কোনো সাবস্ক্রাইবার ইমেইল নেই।
                        </p>
                      ) : (
                        <div className={`divide-y ${ui.divider}`}>
                          {filteredSubscribers.map((sub) => {
                            const isChecked = mailRecipients.includes(
                              sub.email
                            );
                            return (
                              <div
                                key={sub._id}
                                className="py-3 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() =>
                                      handleToggleMailRecipient(sub.email)
                                    }
                                    className="rounded cursor-pointer"
                                  />
                                  <div className="min-w-0">
                                    <p
                                      className={`text-sm font-medium truncate ${ui.textPrimary}`}
                                    >
                                      {sub.email}
                                    </p>
                                    {sub.createdAt && (
                                      <p
                                        className={`text-xs ${ui.textMuted}`}
                                      >
                                        {formatDateTimeBD(sub.createdAt)}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={deletingSubscriberId === sub._id}
                                  onClick={() =>
                                    handleDeleteSubscriber(sub._id)
                                  }
                                  className={`inline-flex items-center gap-1 border px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0 ${
                                    isDay
                                      ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                      : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  {deletingSubscriberId === sub._id
                                    ? "..."
                                    : "Delete"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* REVIEWS MODERATION SECTION */}
                {activeSection === "reviews" && (
                  <div
                    className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                          Customer Reviews Moderation (
                          {filteredReviews.length})
                        </h2>
                        <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                          Approve করলে রিভিউ লাইভ স্টোরফ্রন্টে দেখা যাবে; Reject বা Delete করলে হাইড/মুছে যাবে।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadLocalReviews()}
                        className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Sync Reviews
                      </button>
                    </div>

                    {filteredReviews.length === 0 ? (
                      <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                        এখনো কোনো কাস্টমার রিভিউ জমা পড়েনি।
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {filteredReviews.map((rev) => {
                          const revStatus = rev.status || "pending";
                          return (
                            <div
                              key={rev.id}
                              className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${ui.subCardBg}`}
                            >
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`font-bold text-sm ${ui.textPrimary}`}
                                  >
                                    {rev.name}
                                  </span>
                                  <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                                      isDay
                                        ? "bg-amber-50 text-amber-700 border-amber-200"
                                        : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                                    }`}
                                  >
                                    {"★".repeat(Math.min(5, rev.rating || 5))}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                      revStatus === "approved"
                                        ? isDay
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                        : revStatus === "rejected"
                                        ? isDay
                                          ? "bg-rose-50 text-rose-700 border-rose-200"
                                          : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                        : ui.secondaryBtn
                                    }`}
                                  >
                                    {revStatus}
                                  </span>
                                </div>
                                <p
                                  className={`text-xs sm:text-sm ${ui.textSecondary}`}
                                >
                                  {rev.comment}
                                </p>
                                {rev.photo && (
                                  <img
                                    src={rev.photo}
                                    alt={rev.name}
                                    className={`w-16 h-16 rounded-xl object-cover border mt-1.5 ${ui.divider}`}
                                  />
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleModerateReview(rev.id, "approved")
                                  }
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                                    isDay
                                      ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                                      : "bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-300 border-emerald-800/60"
                                  }`}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleModerateReview(rev.id, "rejected")
                                  }
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReview(rev.id)}
                                  className={`inline-flex items-center gap-1 border px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                                    isDay
                                      ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                      : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* STAFFS ACTIVITY, PASSWORD & PERMISSIONS SECTION */}
                {activeSection === "staffs" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <form
                        onSubmit={handleAddStaffAccount}
                        className={`lg:col-span-5 p-5 sm:p-6 rounded-2xl border space-y-4 h-fit ${ui.cardBg}`}
                      >
                        <h2
                          className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                        >
                          <UserCog className="w-4 h-4" />
                          Add Staff &amp; Set Password
                        </h2>
                        <p className={`text-xs ${ui.textMuted}`}>
                          নতুন স্টাফ যুক্ত করার পর পাশের Permission toggles থেকে কোন কোন সেকশন দেখাবে তা অন করে দিন (ডিফল্টভাবে সব অফ থাকে)।
                        </p>

                        <div>
                          <label
                            className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                          >
                            Staff Name *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Hasan Mahmud"
                            value={newStaffName}
                            onChange={(e) => setNewStaffName(e.target.value)}
                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                            required
                          />
                        </div>

                        <div>
                          <label
                            className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                          >
                            Staff Login Email *
                          </label>
                          <input
                            type="email"
                            placeholder="hasan@maveron.store"
                            value={newStaffEmail}
                            onChange={(e) => setNewStaffEmail(e.target.value)}
                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                            required
                          />
                        </div>

                        <div>
                          <label
                            className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                          >
                            Login Password (min 6 chars) *
                          </label>
                          <input
                            type="password"
                            minLength={6}
                            placeholder="Set password for staff login"
                            value={newStaffPassword}
                            onChange={(e) =>
                              setNewStaffPassword(e.target.value)
                            }
                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                            required
                          />
                        </div>

                        <div>
                          <label
                            className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                          >
                            Role / Designation
                          </label>
                          <input
                            type="text"
                            placeholder="Order & Courier Executive"
                            value={newStaffRoleTitle}
                            onChange={(e) =>
                              setNewStaffRoleTitle(e.target.value)
                            }
                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                          />
                        </div>

                        <button
                          type="submit"
                          className={`w-full py-2.5 rounded-xl text-sm cursor-pointer ${ui.primaryBtn}`}
                        >
                          + Add Staff Account
                        </button>
                      </form>

                      <div
                        className={`lg:col-span-7 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                      >
                        <h2
                          className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}
                        >
                          Staff Accounts, Password Reset &amp; Section
                          Permissions ({staffAccounts.length})
                        </h2>

                        <div className="space-y-4">
                          {staffAccounts.map((st) => {
                            const passDraft = staffPasswordDrafts[st.id] || "";
                            const isResettingPass =
                              updatingStaffPasswordId === st.id;
                            const isSavingPerms = savingStaffPermId === st.id;

                            return (
                              <div
                                key={st.id}
                                className={`border rounded-2xl p-4 space-y-3.5 ${ui.subCardBg}`}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`font-bold text-sm ${ui.textPrimary}`}
                                      >
                                        {st.name}
                                      </span>
                                      <span
                                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                      >
                                        {st.roleTitle}
                                      </span>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                          st.active
                                            ? isDay
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                              : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                            : isDay
                                            ? "bg-rose-50 text-rose-700 border-rose-200"
                                            : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                        }`}
                                      >
                                        {st.active ? "Active" : "Suspended"}
                                      </span>
                                    </div>
                                    <p
                                      className={`text-xs font-mono mt-0.5 ${ui.textMuted}`}
                                    >
                                      {st.email}
                                      {st.lastActiveAt
                                        ? ` • Last active: ${formatDateTimeBD(
                                            st.lastActiveAt
                                          )}`
                                        : ""}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleStaffActive(st.id)}
                                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer self-start sm:self-auto ${ui.secondaryBtn}`}
                                  >
                                    {st.active ? "Suspend" : "Activate"}
                                  </button>
                                </div>

                                {/* Change Staff Login Password Box */}
                                <div
                                  className={`pt-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${ui.divider}`}
                                >
                                  <div className="flex items-center gap-1.5 text-xs">
                                    <KeyRound
                                      className={`w-3.5 h-3.5 shrink-0 ${ui.textMuted}`}
                                    />
                                    <span
                                      className={`font-semibold ${ui.textSecondary}`}
                                    >
                                      Change Password:
                                    </span>
                                    {st.passwordUpdatedAt && (
                                      <span
                                        className={`text-[11px] ${ui.textMuted}`}
                                      >
                                        (Updated{" "}
                                        {formatDateTimeBD(st.passwordUpdatedAt)})
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <input
                                      type="password"
                                      placeholder="New password (6+ chars)"
                                      value={passDraft}
                                      onChange={(e) =>
                                        setStaffPasswordDrafts((prev) => ({
                                          ...prev,
                                          [st.id]: e.target.value,
                                        }))
                                      }
                                      className={`border rounded-xl px-3 py-1.5 text-xs outline-none w-44 sm:w-48 ${ui.inputBg}`}
                                    />
                                    <button
                                      type="button"
                                      disabled={isResettingPass}
                                      onClick={() =>
                                        void handleChangeStaffPassword(st.id)
                                      }
                                      className={`px-3 py-1.5 rounded-xl text-xs cursor-pointer disabled:opacity-50 shrink-0 ${ui.primaryBtn}`}
                                    >
                                      {isResettingPass
                                        ? "Saving..."
                                        : "Update Password"}
                                    </button>
                                  </div>
                                </div>

                                {/* Section Access Toggles */}
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className={`text-xs font-semibold ${ui.textSecondary}`}
                                    >
                                      Allowed Sections:
                                    </span>
                                    <button
                                      type="button"
                                      disabled={isSavingPerms}
                                      onClick={() =>
                                        void handleSaveStaffPermissions(st.id)
                                      }
                                      className={`px-3 py-1 rounded-lg text-xs cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                                    >
                                      {isSavingPerms
                                        ? "Saving..."
                                        : "Save Changes"}
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {STAFF_PERMISSION_LABELS.map((perm) => {
                                      const allowed = Boolean(
                                        st.permissions?.[perm.key]
                                      );
                                      return (
                                        <button
                                          key={perm.key}
                                          type="button"
                                          onClick={() =>
                                            void handleToggleStaffPermission(
                                              st.id,
                                              perm.key
                                            )
                                          }
                                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                                            allowed
                                              ? isDay
                                                ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                                                : "bg-emerald-950/70 text-emerald-300 border-emerald-700/70"
                                              : ui.secondaryBtn
                                          }`}
                                        >
                                          <span className="truncate">
                                            {perm.label}
                                          </span>
                                          <span className="text-[10px] font-bold ml-1">
                                            {allowed ? "ON" : "OFF"}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Staff & Admin Activity Audit Log */}
                    <div
                      className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3
                            className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}
                          >
                            Staff &amp; Admin Action Log ({staffOnlyLogs.length})
                          </h3>
                          <p className={`text-xs ${ui.textMuted}`}>
                            কোন স্টাফ বা অ্যাডমিন কখন লগইন করেছেন, অর্ডার আপডেট করেছেন, কুরিয়ার বুক করেছেন বা স্টক বদলেছেন তার লগ।
                          </p>
                        </div>

                        <select
                          value={staffActivityFilter}
                          onChange={(e) =>
                            setStaffActivityFilter(e.target.value)
                          }
                          className={`border rounded-xl px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer ${ui.mutedInputBg}`}
                        >
                          <option value="All">All Staff &amp; Admin</option>
                          {staffAccounts.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {staffOnlyLogs.length === 0 ? (
                        <p
                          className={`text-sm py-6 text-center ${ui.textMuted}`}
                        >
                          কোনো স্টাফ অ্যাক্টিভিটি লগ পাওয়া যায়নি।
                        </p>
                      ) : (
                        <div className={`divide-y ${ui.divider}`}>
                          {staffOnlyLogs.map((log) => (
                            <div
                              key={log.id}
                              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                  >
                                    {log.type}
                                  </span>
                                  <span
                                    className={`font-bold ${ui.textPrimary}`}
                                  >
                                    {log.actor}
                                  </span>
                                  <span
                                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${ui.mutedInputBg}`}
                                  >
                                    {log.role || "staff"}
                                  </span>
                                </div>
                                <p className={ui.textSecondary}>{log.detail}</p>
                              </div>
                              <span
                                className={`text-xs font-mono shrink-0 ${ui.textMuted}`}
                              >
                                {formatDateTimeBD(log.timestamp)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

      {/* ACTIVITY TIMELINE SECTION */}
{activeSection === "activity" && (() => {
  const typeBadgeClass = (rawType: unknown) => {
    const t = String(rawType || "").toLowerCase();
    if (t === "audit" || t === "security") {
      return isDay
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-amber-950/60 text-amber-300 border-amber-800/60";
    }
    if (t === "order" || t === "checkout") {
      return isDay
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-emerald-950/60 text-emerald-300 border-emerald-800/60";
    }
    if (t === "courier") {
      return isDay
        ? "bg-sky-50 text-sky-700 border-sky-200"
        : "bg-sky-950/60 text-sky-300 border-sky-800/60";
    }
    if (t === "login") {
      return isDay
        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
        : "bg-indigo-950/60 text-indigo-300 border-indigo-800/60";
    }
    if (t === "mail" || t === "review") {
      return isDay
        ? "bg-violet-50 text-violet-700 border-violet-200"
        : "bg-violet-950/60 text-violet-300 border-violet-800/60";
    }
    return ui.secondaryBtn;
  };

  const q = activitySearch.trim().toLowerCase();
  const visibleLogs = filteredActivityLogs.filter((act) => {
    if (!q) return true;
    return (
      String(act.actor || "").toLowerCase().includes(q) ||
      String(act.detail || "").toLowerCase().includes(q) ||
      String(act.type || "").toLowerCase().includes(q) ||
      String(act.role || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className={`p-4 sm:p-5 rounded-xl border space-y-4 ${ui.cardBg}`}>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}>
              Activity Timeline
            </h2>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-md border tabular-nums ${ui.secondaryBtn}`}
            >
              {visibleLogs.length} / {filteredActivityLogs.length}
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
            Login, Checkout, Order Status, Courier Dispatch, Review ও Admin Audit—সব এক টাইমলাইনে।
          </p>
        </div>

        {/* Search Input */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={activitySearch}
            onChange={(e) => setActivitySearch(e.target.value)}
            placeholder="Search actor, order, or detail..."
            className={`px-3 py-1.5 rounded-lg border text-xs outline-none w-full sm:w-64 ${
              ui.inputBg ?? ui.cardBg
            } ${ui.textPrimary} ${ui.divider}`}
          />
          {activitySearch && (
            <button
              type="button"
              onClick={() => setActivitySearch("")}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5 pb-1">
        {[
          "All",
          "Login",
          "Checkout",
          "Order",
          "Courier",
          "Review",
          "Mail",
          "Audit",
        ].map((tp) => {
          const isSelected = activityFilter === tp;
          return (
            <button
              key={tp}
              type="button"
              onClick={() => setActivityFilter(tp)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                isSelected ? ui.navActive : ui.secondaryBtn
              }`}
            >
              {tp}
            </button>
          );
        })}
      </div>

      {/* Log List */}
      {visibleLogs.length === 0 ? (
        <div className={`py-8 text-center border rounded-xl ${ui.divider}`}>
          <p className={`text-xs sm:text-sm ${ui.textMuted}`}>
            এই ফিল্টারে কোনো অ্যাক্টিভিটি লগ পাওয়া যায়নি।
          </p>
          {(activityFilter !== "All" || activitySearch) && (
            <button
              type="button"
              onClick={() => {
                setActivityFilter("All");
                setActivitySearch("");
              }}
              className={`mt-2.5 inline-flex items-center px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div
          className={`border rounded-xl divide-y overflow-hidden ${ui.divider}`}
        >
          {visibleLogs.map((act) => (
            <div
              key={act.id}
              className={`px-3.5 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2 transition-colors ${ui.hoverRow}`}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${typeBadgeClass(
                      act.type
                    )}`}
                  >
                    {act.type}
                  </span>
                  <span className={`text-xs sm:text-sm font-bold ${ui.textPrimary}`}>
                    {act.actor}
                  </span>
                  {act.role && (
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md border ${ui.mutedInputBg}`}
                    >
                      {act.role}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs leading-relaxed break-words ${ui.textSecondary}`}
                >
                  {act.detail}
                </p>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                <span
                  className={`text-[11px] font-mono tabular-nums ${ui.textMuted}`}
                >
                  {formatDateTimeBD(act.timestamp)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(
                      `[${act.type}] ${act.actor}: ${act.detail} (${formatDateTimeBD(
                        act.timestamp
                      )})`
                    );
                  }}
                  className={`text-[10px] font-medium px-2 py-0.5 rounded border cursor-pointer ${ui.secondaryBtn}`}
                >
                  Copy Log
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
})()}         
           
{/* SETTINGS SECTION */}
{activeSection === "settings" && (
  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
    {/* Left 7 Cols: Storefront, Delivery & Payment Configuration */}
    <form
      onSubmit={handleSaveDeliverySettings}
      className={`xl:col-span-7 p-4 sm:p-5 rounded-xl border space-y-5 ${ui.cardBg}`}
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-inherit">
        <div>
          <h2 className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}>
            Storefront, Delivery &amp; Payment Settings
          </h2>
          <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
            চার্জ, বিকাশ/নগদ/রকেট নম্বর, থিম এবং অ্যানাউন্সমেন্ট সেভ করলেই মেইন স্টোরে আপডেট হবে।
          </p>
        </div>
        <span
          className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border shrink-0 tabular-nums ${ui.secondaryBtn}`}
        >
          Sync v{deliverySettings.syncVersion || 1}
        </span>
      </div>

      {/* Group 1: Brand & Storefront */}
      <div className="space-y-3">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${ui.textMuted}`}
        >
          Brand &amp; Storefront
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Store Brand Name
            </label>
            <input
              type="text"
              value={deliverySettings.storeName}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  storeName: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
            />
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Support Email (Sender)
            </label>
            <input
              type="email"
              value={deliverySettings.supportEmail}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  supportEmail: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Storefront Theme Preset
            </label>
            <select
              value={
                deliverySettings.storefrontThemePreset || "maveron-obsidian"
              }
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  storefrontThemePreset:
                    e.target.value === "maveron-ivory"
                      ? "maveron-ivory"
                      : "maveron-obsidian",
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none cursor-pointer ${ui.inputBg}`}
            >
              <option value="maveron-obsidian">
                Obsidian Luxury (Dark)
              </option>
              <option value="maveron-ivory">
                Ivory Editorial (Light)
              </option>
            </select>
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Hero Announcement Banner
            </label>
            <input
              type="text"
              placeholder="e.g. Free Delivery above ৳2,500!"
              value={deliverySettings.heroAnnouncement || ""}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  heroAnnouncement: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
            />
          </div>
        </div>
      </div>

      {/* Group 2: Delivery Charges & Order Limits */}
      <div className="space-y-3 pt-2 border-t border-inherit">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${ui.textMuted}`}
        >
          Delivery Charges &amp; Thresholds (৳)
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Inside Mymensingh
            </label>
            <input
              type="number"
              min={0}
              value={deliverySettings.insideMymensinghCharge}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  insideMymensinghCharge: Number(e.target.value),
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
            />
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Outside Mymensingh
            </label>
            <input
              type="number"
              min={0}
              value={deliverySettings.outsideMymensinghCharge}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  outsideMymensinghCharge: Number(e.target.value),
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
            />
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Free Delivery Min
            </label>
            <input
              type="number"
              min={0}
              value={deliverySettings.freeDeliveryThreshold}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  freeDeliveryThreshold: Number(e.target.value),
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
            />
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Min Order Value
            </label>
            <input
              type="number"
              min={0}
              value={deliverySettings.minOrderAmount}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  minOrderAmount: Number(e.target.value),
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
            />
          </div>
        </div>
      </div>

      {/* Group 3: Mobile Banking & Courier */}
      <div className="space-y-3 pt-2 border-t border-inherit">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${ui.textMuted}`}
        >
          Mobile Banking &amp; Dispatch
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              bKash Number
            </label>
            <input
              type="text"
              value={deliverySettings.bkashNumber}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  bkashNumber: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono outline-none ${ui.inputBg}`}
            />
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Nagad Number
            </label>
            <input
              type="text"
              value={deliverySettings.nagadNumber}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  nagadNumber: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono outline-none ${ui.inputBg}`}
            />
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Rocket Number
            </label>
            <input
              type="text"
              value={deliverySettings.rocketNumber}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  rocketNumber: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono outline-none ${ui.inputBg}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Default Courier Partner
            </label>
            <select
              value={deliverySettings.defaultCourier}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  defaultCourier: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none cursor-pointer ${ui.inputBg}`}
            >
              {COURIER_PARTNERS.map((cp) => (
                <option key={cp} value={cp}>
                  {cp}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
            >
              Warehouse / Pickup Address
            </label>
            <input
              type="text"
              value={deliverySettings.warehouseAddress}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  warehouseAddress: e.target.value,
                }))
              }
              className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
            />
          </div>
        </div>
      </div>

      {/* Flags & Submit */}
      <div className="pt-3 border-t border-inherit flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <label
            className={`inline-flex items-center gap-2 text-xs font-semibold cursor-pointer ${ui.textSecondary}`}
          >
            <input
              type="checkbox"
              checked={deliverySettings.codEnabled}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  codEnabled: e.target.checked,
                }))
              }
              className="rounded cursor-pointer"
            />
            Cash on Delivery (COD) Active
          </label>

          <label
            className={`inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-2.5 py-1 rounded-lg border ${
              deliverySettings.maintenanceMode
                ? isDay
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-amber-950/60 text-amber-300 border-amber-800/60"
                : `${ui.textSecondary} border-transparent`
            }`}
          >
            <input
              type="checkbox"
              checked={deliverySettings.maintenanceMode}
              onChange={(e) =>
                setDeliverySettings((prev) => ({
                  ...prev,
                  maintenanceMode: e.target.checked,
                }))
              }
              className="rounded cursor-pointer"
            />
            Store Maintenance Notice
          </label>
        </div>

        <button
          type="submit"
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer shrink-0 ${ui.primaryBtn}`}
        >
          Save &amp; Sync Store Settings
        </button>
      </div>
    </form>

    {/* Right 5 Cols: Automation, Appearance & Navigation */}
    <div
      className={`xl:col-span-5 p-4 sm:p-5 rounded-xl border space-y-4 ${ui.cardBg}`}
    >
      <div className="pb-3 border-b border-inherit">
        <h2 className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}>
          Automation, Theme &amp; Quick Links
        </h2>
        <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
          অ্যাডমিন ভিউ, ইনভেন্টরি অটোমেশন ও লাইভ স্টোর শর্টকাট।
        </p>
      </div>

      <div
        className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${ui.subCardBg}`}
      >
        <div>
          <p className={`text-xs sm:text-sm font-semibold ${ui.textPrimary}`}>
            Admin Appearance ({isDay ? "Day Mode" : "Night Mode"})
          </p>
          <p className={`text-[11px] ${ui.textMuted}`}>
            যেকোনো সময় সফট ডে বা ডার্ক নাইট মোডে সুইচ করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleTheme}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer shrink-0 ${ui.secondaryBtn}`}
        >
          {isDay ? (
            <>
              <Moon className="w-3.5 h-3.5" />
              Night Mode
            </>
          ) : (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-300" />
              Day Mode
            </>
          )}
        </button>
      </div>

      <div
        className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${ui.subCardBg}`}
      >
        <div>
          <p className={`text-xs sm:text-sm font-semibold ${ui.textPrimary}`}>
            Auto Deduct Product Stock
          </p>
          <p className={`text-[11px] ${ui.textMuted}`}>
            অর্ডার Confirmed / Shipped / Delivered হলে স্টক অটোমেটিক কমবে।
          </p>
        </div>
        <input
          type="checkbox"
          checked={autoDeductStock}
          onChange={(e) => setAutoDeductStock(e.target.checked)}
          className="w-4 h-4 cursor-pointer shrink-0"
        />
      </div>

      <div>
        <label
          className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
        >
          Packing Slip Footer Note
        </label>
        <input
          type="text"
          value={deliverySettings.slipFooterNote}
          onChange={(e) =>
            setDeliverySettings((prev) => ({
              ...prev,
              slipFooterNote: e.target.value,
            }))
          }
          className={`w-full border rounded-lg px-3 py-2 text-xs outline-none ${ui.inputBg}`}
        />
      </div>

      <div className="space-y-2 pt-2 border-t border-inherit">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${ui.textMuted}`}
        >
          Live Storefront Links
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Link
            href="/"
            className={`px-3 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between ${ui.secondaryBtn}`}
          >
            <span>{BRAND_NAME} Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/track-order"
            className={`px-3 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between ${ui.secondaryBtn}`}
          >
            <span>Public Order Tracking</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  </div>
)}
              </>
            )}
          </main>

          <footer
            className={`mt-auto border-t px-4 sm:px-6 py-3.5 text-xs flex flex-col sm:flex-row items-center justify-between gap-2 ${ui.footerBg}`}
          >
            <p className={`font-semibold ${ui.textSecondary}`}>
              {deliverySettings.storeName || BRAND_NAME} — {BRAND_TAGLINE}
            </p>
            <p className={`font-mono text-[11px] ${ui.textMuted}`}>
              © {new Date().getFullYear()}{" "}
              {deliverySettings.storeName || BRAND_NAME} • {SUPPORT_EMAIL}
            </p>
          </footer>
        </div>
      </div>


      {/* ORDER DETAILS DRAWER / MODAL */}
{selectedOrder && (
  <div
    className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4"
    onClick={() => setSelectedOrder(null)}
  >
    <div
      className={`border rounded-xl shadow-xl w-full max-w-xl p-4 sm:p-5 space-y-4 max-h-[90vh] overflow-y-auto ${ui.cardBg}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div
        className={`flex items-start justify-between gap-3 border-b pb-3 ${ui.divider}`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
            >
              Order Details
            </span>
            {selectedOrder.status && (
              <span
                className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${ui.secondaryBtn}`}
              >
                {selectedOrder.status}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <h3
              className={`text-sm sm:text-base font-bold font-mono truncate ${ui.textPrimary}`}
            >
              #{selectedOrder._id}
            </h3>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(String(selectedOrder._id));
              }}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${ui.secondaryBtn}`}
            >
              Copy ID
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close order details"
          onClick={() => setSelectedOrder(null)}
          className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${ui.secondaryBtn}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {(() => {
        const pay = extractPaymentInfo(selectedOrder.address);
        const wallet = isWalletMethod(pay.method);
        const totalItemsQty =
          selectedOrder.items?.reduce(
            (sum, item) => sum + (Number(item.quantity) || 0),
            0
          ) || 0;

        return (
          <div className="space-y-3 text-xs">
            {/* Customer & Delivery Info */}
            <div
              className={`p-3 rounded-lg border space-y-1.5 ${ui.subCardBg} ${ui.divider}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`text-sm font-bold ${ui.textPrimary}`}>
                  {selectedOrder.customerName}
                </p>
                <div className="inline-flex items-center gap-1.5">
                  <span className={`font-mono text-xs ${ui.textSecondary}`}>
                    {selectedOrder.phone}
                  </span>
                  {selectedOrder.phone && (
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          String(selectedOrder.phone)
                        );
                      }}
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${ui.secondaryBtn}`}
                    >
                      Copy
                    </button>
                  )}
                </div>
              </div>

              <p className={`leading-relaxed ${ui.textMuted}`}>
                {selectedOrder.address}
              </p>

              {selectedOrder.courierTrackingCode && (
                <div
                  className={`pt-1.5 mt-1.5 border-t flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] ${ui.divider} ${ui.textSecondary}`}
                >
                  <span>
                    Courier: {selectedOrder.courierName || "Courier"} •{" "}
                    {selectedOrder.courierTrackingCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        String(selectedOrder.courierTrackingCode)
                      );
                    }}
                    className={`px-2 py-0.5 rounded border font-sans text-[10px] font-medium cursor-pointer ${ui.secondaryBtn}`}
                  >
                    Copy Tracking
                  </button>
                </div>
              )}
            </div>

            {/* Payment & Verification */}
            <div
              className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${ui.subCardBg} ${ui.divider}`}
            >
              <div className="space-y-0.5">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
                >
                  Payment Details
                </p>
                <p className={`text-xs sm:text-sm font-bold ${ui.textPrimary}`}>
                  {pay.method}
                  {pay.trxId ? (
                    <span className="font-mono font-semibold">
                      {" "}
                      • TrxID: {pay.trxId}
                    </span>
                  ) : null}
                </p>
                {wallet && (
                  <p
                    className={`text-[11px] font-mono tabular-nums ${ui.textMuted}`}
                  >
                    Advance: ৳{Number(pay.advancePaid || 0).toLocaleString()}{" "}
                    • COD Due: ৳
                    {Number(
                      pay.codDue ?? selectedOrder.totalAmount
                    ).toLocaleString()}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextStateLabel = selectedOrder.paymentVerified
                    ? "unverify"
                    : "mark as verified/paid";
                  if (
                    window.confirm(
                      `Are you sure you want to ${nextStateLabel} payment for #${selectedOrder._id}?`
                    )
                  ) {
                    void handleTogglePaymentVerified(selectedOrder);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 ${
                  selectedOrder.paymentVerified
                    ? isDay
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                    : ui.secondaryBtn
                }`}
              >
                {selectedOrder.paymentVerified
                  ? "Verified / Paid ✓"
                  : "Mark Verified"}
              </button>
            </div>

            {/* Ordered Items */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
                >
                  Ordered Items
                </p>
                <span
                  className={`text-[11px] font-mono tabular-nums ${ui.textMuted}`}
                >
                  {selectedOrder.items?.length || 0} SKU • {totalItemsQty} pcs
                </span>
              </div>

              <div
                className={`divide-y border rounded-lg overflow-hidden ${ui.divider}`}
              >
                {selectedOrder.items?.map((line, i) => (
                  <div
                    key={`${line.name}-${i}`}
                    className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className={`font-semibold truncate ${ui.textPrimary}`}>
                        {line.name}
                      </p>
                      <p className={`text-[11px] ${ui.textMuted}`}>
                        {[line.size, line.color].filter(Boolean).join(" • ") ||
                          "Standard"}{" "}
                        • ৳{Number(line.price).toLocaleString()} ×{" "}
                        {line.quantity}
                      </p>
                    </div>
                    <span
                      className={`font-bold font-mono tabular-nums shrink-0 ${ui.textPrimary}`}
                    >
                      ৳{(line.price * line.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total & Actions */}
            <div
              className={`pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ui.divider}`}
            >
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
                >
                  Grand Total
                </p>
                <span
                  className={`text-base font-bold font-mono tabular-nums ${ui.textPrimary}`}
                >
                  ৳{Number(selectedOrder.totalAmount).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPackingSlipOrder(selectedOrder)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Slip
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyOrderSummary(selectedOrder)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${ui.primaryBtn}`}
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Summary
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  </div>
)}

{/* PACKING SLIP PRINT MODAL (SUPPORTS 1 OR 2 SLIPS PER PAGE TOP/BOTTOM) */}
{(packingSlipOrder || printSlipQueue.length > 0) && (() => {
  const queuedOrders: OrderItem[] =
    printSlipQueue.length > 0
      ? printSlipQueue
      : packingSlipOrder
      ? [packingSlipOrder]
      : [];

  const totalSlipCount = queuedOrders.length;
  const totalPrintPages = Math.ceil(totalSlipCount / 2);
  const isTwoPerSheet = totalSlipCount >= 2;

  const slipPages: OrderItem[][] = [];
  for (let i = 0; i < queuedOrders.length; i += 2) {
    slipPages.push(queuedOrders.slice(i, i + 2));
  }

  const closeAllSlipView = () => {
    setPackingSlipOrder(null);
    setPrintSlipQueue([]);
  };

const handleAddCurrentToSheet = (ord: OrderItem) => {
    setPrintSlipQueue((prev) => {
      const exists = prev.some((item) => item._id === ord._id);
      if (exists) return prev;
      return [...prev, ord];
    });
    setPackingSlipOrder(null);
  };

  return (
    <div
      id="packing-slip-modal-backdrop"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4 print:static print:block print:bg-transparent print:p-0"
      onClick={closeAllSlipView}
    >
      <div
        id="packing-slip-print-area"
        onClick={(e) => e.stopPropagation()}
        className={`bg-white text-slate-900 border border-slate-300 rounded-xl shadow-xl w-full p-4 sm:p-5 max-h-[92vh] overflow-y-auto print:max-h-none print:overflow-visible print:border-0 print:rounded-none print:shadow-none print:p-0 ${
          isTwoPerSheet ? "max-w-2xl space-y-3 two-up-sheet" : "max-w-xl space-y-4"
        }`}
      >
        {/* Top Sheet Helper Bar (No Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">
              Print Sheet Mode:{" "}
              {isTwoPerSheet ? "2 Slips / Page (Top & Bottom)" : "1 Slip"} •{" "}
              {totalSlipCount} Slip(s) / {totalPrintPages} A4 Page(s)
            </span>
            {printSlipQueue.length > 0 && (
              <button
                type="button"
                onClick={() => setPrintSlipQueue([])}
                className="px-2.5 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 font-semibold cursor-pointer"
              >
                Clear Queue ({printSlipQueue.length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {packingSlipOrder && printSlipQueue.length < 2 && (
              <button
                type="button"
                onClick={() => handleAddCurrentToSheet(packingSlipOrder)}
                className="px-3 py-1 rounded border border-amber-300 bg-amber-50 text-amber-900 font-bold cursor-pointer"
              >
                + Add to 2-in-1 Sheet
              </button>
            )}
            <button
              type="button"
              onClick={closeAllSlipView}
              className="px-3 py-1 rounded border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print {isTwoPerSheet ? "2-in-1 Sheet" : "Packing Slip"}
            </button>
          </div>
        </div>

        {slipPages.map((pageSlips, pageIdx) => {
          const isSheetTwoUp = pageSlips.length === 2;
          return (
            <div
              key={`slip-page-${pageIdx}`}
              className={`print-a4-page ${
                isSheetTwoUp ? "two-up-sheet space-y-3" : "space-y-3"
              }`}
            >
              {pageSlips.map((slipOrder, slipIdx) => {
                const globalSlipIndex = pageIdx * 2 + slipIdx;
                const pay = extractPaymentInfo(slipOrder.address);
                const codCollectable =
                  pay.codDue !== null
                    ? pay.codDue
                    : slipOrder.paymentVerified
                    ? 0
                    : Number(slipOrder.totalAmount) || 0;

                const shortOrderCode = String(slipOrder._id || "")
                  .slice(-8)
                  .toUpperCase();
                const scanCodeValue = String(
                  slipOrder.courierTrackingCode || slipOrder._id || ""
                ).trim();
                const qrImageUrl = scanCodeValue
                  ? `https://api.qrserver.com/v1/create-qr-code/?size=110x110&margin=2&data=${encodeURIComponent(
                      scanCodeValue
                    )}`
                  : "";

                const barcodeBars = scanCodeValue
                  .split("")
                  .flatMap((ch, charIdx) => {
                    const code = ch.charCodeAt(0);
                    return [
                      {
                        key: `${charIdx}-a`,
                        width: code % 2 === 0 ? 2 : 1,
                        gap: 1,
                      },
                      {
                        key: `${charIdx}-b`,
                        width: code % 3 === 0 ? 2.5 : 1.5,
                        gap: code % 2 === 0 ? 2 : 1,
                      },
                    ];
                  });

                const orderItemsSummaryText =
                  slipOrder.items
                    ?.map((line) => {
                      const variant = [line.size, line.color]
                        .filter(Boolean)
                        .join(" / ");
                      const qty = Number(line.quantity) || 1;
                      return `${qty}x ${line.name}${
                        variant ? ` (${variant})` : ""
                      }`;
                    })
                    .join(", ") || "";

                return (
                  <div
                    key={`${slipOrder._id}-${slipIdx}`}
                    className="space-y-2"
                  >
                    {slipIdx > 0 && (
                      <div className="cut-divider my-2 border-t-2 border-dashed border-slate-400 relative flex items-center justify-center">
                        <span className="bg-white px-2 text-[10px] font-mono font-bold tracking-widest text-slate-500 -mt-2.5">
                          ✂ CUT HERE (TOP / BOTTOM SLIP)
                        </span>
                      </div>
                    )}

                    <div
                      className={`slip-card bg-white text-slate-900 ${
                        isTwoPerSheet
                          ? "border border-slate-300 rounded-lg p-3 space-y-2 text-[11px]"
                          : "space-y-3.5"
                      }`}
                    >
                      {/* Header */}
                      <div
                        className={`flex items-start justify-between gap-3 border-b border-slate-200 ${
                          isTwoPerSheet ? "pb-1.5" : "pb-3"
                        }`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                            {BRAND_TAGLINE}
                          </p>
                          <h2
                            className={`${
                              isTwoPerSheet
                                ? "text-sm sm:text-base"
                                : "text-lg sm:text-xl"
                            } font-extrabold tracking-tight text-slate-950`}
                          >
                            {deliverySettings.storeName || BRAND_NAME}
                          </h2>
                          <p className="text-[10px] text-slate-600 leading-snug">
                            {[
                              deliverySettings.warehouseAddress,
                              deliverySettings.supportPhone,
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        </div>

                        <div className="text-right shrink-0 space-y-0.5">
                          <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-slate-300 bg-slate-100 text-slate-800">
                            PACKING SLIP #{globalSlipIndex + 1}
                          </span>
                          <p className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                            #{shortOrderCode}
                          </p>
                          <p className="font-mono text-[10px] text-slate-500 tabular-nums">
                            {formatDateTimeBD(slipOrder.createdAt)}
                          </p>
                        </div>
                      </div>

                      {/* Barcode & QR Scan Strip for Rider Pickup */}
                      {scanCodeValue && (
                        <div
                          className={`flex items-center justify-between gap-2.5 bg-slate-50 border border-slate-200 rounded-lg ${
                            isTwoPerSheet ? "p-2" : "p-3"
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-slate-600">
                              <span>
                                {slipOrder.courierTrackingCode
                                  ? "Consignment / Tracking Barcode"
                                  : "Order ID Barcode"}
                              </span>
                              <span className="font-mono text-slate-500">
                                - ORD #{shortOrderCode}
                              </span>
                            </div>

                            <div className="bg-white border border-slate-200 rounded px-2 py-1 inline-flex flex-col items-start max-w-full overflow-hidden">
                              <div
                                className={`flex items-stretch ${
                                  isTwoPerSheet ? "h-6" : "h-8"
                                }`}
                              >
                                {barcodeBars.map((bar) => (
                                  <span
                                    key={bar.key}
                                    style={{
                                      width: `${bar.width}px`,
                                      marginRight: `${bar.gap}px`,
                                    }}
                                    className="bg-slate-950 inline-block h-full shrink-0"
                                  />
                                ))}
                              </div>
                              <span className="font-mono text-[10px] font-bold tracking-widest text-slate-900 mt-0.5 break-all">
                                {scanCodeValue}
                              </span>
                            </div>
                          </div>

                          {qrImageUrl && (
                            <div className="shrink-0 flex flex-col items-center bg-white border border-slate-200 rounded-lg p-1">
                              <img
                                src={qrImageUrl}
                                alt={`QR Code for ${scanCodeValue}`}
                                className={`${
                                  isTwoPerSheet ? "w-12 h-12" : "w-16 h-16"
                                } object-contain`}
                              />
                              <span className="text-[8px] font-mono font-semibold text-slate-600 mt-0.5">
                                SCAN ME
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Recipient & Parcel Summary */}
                      <div
                        className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 rounded-lg border border-slate-200 ${
                          isTwoPerSheet ? "p-2.5 text-[11px]" : "p-3.5"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold uppercase tracking-wider text-[9px] text-slate-500">
                            Deliver To
                          </p>
                          <p className="font-bold text-xs sm:text-sm text-slate-950">
                            {slipOrder.customerName}
                          </p>
                          <p className="font-mono text-[11px] font-semibold text-slate-800 tabular-nums">
                            {slipOrder.phone}
                          </p>
                          <p className="text-slate-600 leading-snug">
                            {pay.cleanStreet || slipOrder.address}
                          </p>
                        </div>

                        <div className="sm:text-right space-y-0.5 sm:border-l sm:border-slate-200 sm:pl-3">
                          <p className="font-bold uppercase tracking-wider text-[9px] text-slate-500">
                            Parcel &amp; Payment
                          </p>
                          <p className="font-semibold text-slate-900">
                            Courier:{" "}
                            <span className="font-bold">
                              {slipOrder.courierName ||
                                deliverySettings.defaultCourier}
                            </span>
                          </p>
                          {slipOrder.courierTrackingCode && (
                            <p className="font-mono text-[10px] font-bold text-slate-900 tabular-nums">
                              AWB/Trk: {slipOrder.courierTrackingCode}
                            </p>
                          )}
                          <p className="text-slate-700">
                            Method:{" "}
                            <span className="font-semibold">{pay.method}</span>
                            {pay.trxId ? (
                              <span className="font-mono text-[10px]">
                                {" "}
                                ({pay.trxId})
                              </span>
                            ) : null}
                          </p>
                          <div className="pt-0.5">
                            <span className="text-[10px] font-semibold text-slate-600 mr-1">
                              COD Collect:
                            </span>
                            <span className="text-xs sm:text-sm font-extrabold font-mono text-slate-950 tabular-nums">
                              ৳{Number(codCollectable).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Order Items Summary for Fast Packing */}
                      {orderItemsSummaryText && (
                        <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[11px]">
                          <span className="font-bold uppercase tracking-wider text-[9px] text-amber-800 mr-1.5">
                            Quick Summary:
                          </span>
                          <span className="font-semibold text-slate-900 leading-snug">
                            {orderItemsSummaryText}
                          </span>
                        </div>
                      )}

                      {/* Line Items Table */}
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase tracking-wider text-[9px]">
                              <th className="py-1.5 px-2.5 font-bold">
                                Product
                              </th>
                              <th className="py-1.5 px-2.5 font-bold">
                                Variant
                              </th>
                              <th className="py-1.5 px-2.5 font-bold text-center">
                                Qty
                              </th>
                              <th className="py-1.5 px-2.5 font-bold text-right">
                                Amount
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {slipOrder.items?.map((line, i) => (
                              <tr key={`${line.name}-${i}`}>
                                <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                                  {line.name}
                                </td>
                                <td className="py-1.5 px-2.5 text-slate-600">
                                  {[line.size, line.color]
                                    .filter(Boolean)
                                    .join(" / ") || "Standard"}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-bold font-mono tabular-nums text-slate-900">
                                  {line.quantity}
                                </td>
                                <td className="py-1.5 px-2.5 text-right font-bold font-mono tabular-nums text-slate-900">
                                  ৳
                                  {(
                                    line.price * line.quantity
                                  ).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Totals Row */}
                      <div className="border-t border-slate-300 pt-1.5 flex items-center justify-between text-[11px]">
                        <span className="font-mono text-[10px] text-slate-600 tabular-nums">
                          Total Items: {slipOrder.items?.length || 0} line(s) •{" "}
                          {slipOrder.items?.reduce(
                            (sum: number, item: { quantity?: number | string }) =>
                              sum + (Number(item.quantity) || 0),
                            0
                          ) || 0}{" "}
                          pcs
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold font-mono text-slate-950 tabular-nums">
                          Invoice Total: ৳
                          {Number(slipOrder.totalAmount).toLocaleString()}
                        </span>
                      </div>

                      {/* Footer Note */}
                      {!isTwoPerSheet && deliverySettings.slipFooterNote && (
                        <p className="text-[11px] text-center text-slate-500 border-t border-dashed border-slate-300 pt-2">
                          {deliverySettings.slipFooterNote}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}

        {/* Bottom Action Buttons (No Print) */}
        <div className="no-print flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closeAllSlipView}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Close
          </button>
          {packingSlipOrder && printSlipQueue.length < 2 && (
            <button
              type="button"
              onClick={() => handleAddCurrentToSheet(packingSlipOrder)}
              className="px-3.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              + Add 2nd Slip to Sheet
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print {isTwoPerSheet ? "2-in-1 Sheet" : "Packing Slip"}
          </button>
        </div>
      </div>
    </div>
  );
})()}

    {/* CUSTOMER HISTORY MODAL */}
{selectedCustomer && (
  <div
    className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4"
    onClick={() => setSelectedCustomerPhone(null)}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className={`border rounded-xl shadow-xl w-full max-w-xl p-4 sm:p-5 space-y-4 max-h-[90vh] overflow-y-auto ${ui.cardBg}`}
    >
      {/* Header */}
      <div
        className={`flex items-start justify-between gap-3 border-b pb-3 ${ui.divider}`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
            >
              Customer History
            </span>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded border tabular-nums ${ui.secondaryBtn}`}
            >
              {selectedCustomer.orderCount} Orders
            </span>
          </div>

          <h3
            className={`text-base sm:text-lg font-bold truncate ${ui.textPrimary}`}
          >
            {selectedCustomer.name || "Customer"}
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`font-mono tabular-nums ${ui.textSecondary}`}>
              {selectedCustomer.phone}
            </span>
            {selectedCustomer.phone && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(
                    String(selectedCustomer.phone)
                  );
                }}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${ui.secondaryBtn}`}
              >
                Copy Phone
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          aria-label="Close customer history"
          onClick={() => setSelectedCustomerPhone(null)}
          className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${ui.secondaryBtn}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Customer Metrics Strip */}
      {(() => {
        const orders = selectedCustomer.orders || [];
        const totalSpent = Number(selectedCustomer.totalSpent || 0);
        const avgOrder =
          selectedCustomer.orderCount > 0
            ? Math.round(totalSpent / selectedCustomer.orderCount)
            : 0;

        return (
          <>
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div
                className={`p-2.5 rounded-lg border ${ui.subCardBg} ${ui.divider}`}
              >
                <p className={`text-[10px] font-semibold uppercase ${ui.textMuted}`}>
                  Total Orders
                </p>
                <p
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${ui.textPrimary}`}
                >
                  {selectedCustomer.orderCount}
                </p>
              </div>

              <div
                className={`p-2.5 rounded-lg border ${ui.subCardBg} ${ui.divider}`}
              >
                <p className={`text-[10px] font-semibold uppercase ${ui.textMuted}`}>
                  Total Spent
                </p>
                <p
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${ui.textPrimary}`}
                >
                  ৳{totalSpent.toLocaleString()}
                </p>
              </div>

              <div
                className={`p-2.5 rounded-lg border ${ui.subCardBg} ${ui.divider}`}
              >
                <p className={`text-[10px] font-semibold uppercase ${ui.textMuted}`}>
                  Avg. Order
                </p>
                <p
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${ui.textPrimary}`}
                >
                  ৳{avgOrder.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Order History List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
                >
                  Past Orders ({orders.length})
                </p>
                {typeof setSelectedOrder === "function" && (
                  <span className={`text-[10px] ${ui.textMuted}`}>
                    Click an order to open details
                  </span>
                )}
              </div>

              {orders.length === 0 ? (
                <div
                  className={`p-6 text-center rounded-lg border text-xs ${ui.divider} ${ui.textMuted}`}
                >
                  No orders recorded for this customer.
                </div>
              ) : (
                <div
                  className={`border rounded-lg divide-y overflow-hidden ${ui.divider}`}
                >
                  {orders.map((ord) => {
                    const ordWithMeta = ord as typeof ord & {
                      createdAt?: string | Date;
                      courierTrackingCode?: string;
                      paymentVerified?: boolean;
                    };

                    const statusLabel = String(ord.status || "Pending");
                    const isCancelled =
                      statusLabel.toLowerCase().includes("cancel") ||
                      statusLabel.toLowerCase().includes("return");
                    const isCompleted =
                      statusLabel.toLowerCase().includes("deliver") ||
                      statusLabel.toLowerCase().includes("complete");

                    return (
                      <div
                        key={ord._id}
                        onClick={() => {
                          if (typeof setSelectedOrder === "function") {
                            setSelectedCustomerPhone(null);
                            setSelectedOrder(ord);
                          }
                        }}
                        className={`p-3 flex items-start justify-between gap-3 text-xs transition-colors ${
                          typeof setSelectedOrder === "function"
                            ? `cursor-pointer ${ui.hoverRow}`
                            : ui.subCardBg
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-mono text-xs font-bold tabular-nums ${ui.textPrimary}`}
                            >
                              #{String(ord._id || "").slice(-8).toUpperCase()}
                            </span>

                            <span
                              className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${
                                isCancelled
                                  ? isDay
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-rose-950/60 text-rose-300 border-rose-800/60"
                                  : isCompleted
                                  ? isDay
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-emerald-950/60 text-emerald-300 border-emerald-800/60"
                                  : ui.secondaryBtn
                              }`}
                            >
                              {statusLabel}
                            </span>

                            {ordWithMeta.paymentVerified && (
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                  isDay
                                    ? "bg-sky-50 text-sky-700 border-sky-200"
                                    : "bg-sky-950/60 text-sky-300 border-sky-800/60"
                                }`}
                              >
                                Paid
                              </span>
                            )}

                            {ordWithMeta.createdAt && (
                              <span
                                className={`text-[11px] font-mono tabular-nums ${ui.textMuted}`}
                              >
                                {formatDateTimeBD(ordWithMeta.createdAt)}
                              </span>
                            )}
                          </div>

                          <p
                            className={`text-xs leading-snug break-words ${ui.textSecondary}`}
                          >
                            {ord.items
                              ?.map((i) => `${i.name} ×${i.quantity}`)
                              .join(", ") || "—"}
                          </p>

                          {ordWithMeta.courierTrackingCode && (
                            <p
                              className={`text-[11px] font-mono tabular-nums ${ui.textMuted}`}
                            >
                              Tracking: {ordWithMeta.courierTrackingCode}
                            </p>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-xs sm:text-sm font-bold font-mono tabular-nums ${ui.textPrimary}`}
                          >
                            ৳{Number(ord.totalAmount).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        );
      })()}
    </div>
  </div>
)} 
{/* EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4"
          onClick={() => {
            if (!savingEdit && !processingImage) {
              setEditingProduct(null);
            }
          }}
        >
          <form
            onSubmit={handleSaveProductEdit}
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-xl shadow-xl w-full max-w-xl p-4 sm:p-5 space-y-3.5 max-h-[90vh] overflow-y-auto ${ui.cardBg}`}
          >
            {/* Header */}
            <div
              className={`flex items-start justify-between gap-3 border-b pb-3 ${ui.divider}`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${ui.textMuted}`}
                >
                  Catalog Editor
                </p>
                <h3
                  className={`text-base sm:text-lg font-bold truncate ${ui.textPrimary}`}
                >
                  Edit Product
                </h3>
              </div>

              <button
                type="button"
                aria-label="Close edit product modal"
                disabled={savingEdit || processingImage}
                onClick={() => setEditingProduct(null)}
                className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-50 shrink-0 ${ui.secondaryBtn}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Product Name & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  className={`block text-xs font-medium ${ui.textSecondary}`}
                >
                  Product Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label
                  className={`block text-xs font-medium ${ui.textSecondary}`}
                >
                  Category (Auto-syncs)
                </label>
                <select
                  value={editSubCategory}
                  onChange={(e) => {
                    const nextSub = e.target.value;
                    setEditSubCategory(nextSub);
                    if (
                      deriveMainCategory(nextSub) === "fashion" &&
                      isGarmentOrFootwearWithSizes(nextSub)
                    ) {
                      setEditSizesText(
                        getDefaultSizesForSubCategory(nextSub).join(", ")
                      );
                    }
                  }}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-medium outline-none cursor-pointer ${ui.inputBg}`}
                >
                  {STORE_SUBCATEGORIES.map((catLabel) => (
                    <option key={catLabel} value={catLabel}>
                      {catLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pricing & Inventory */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                >
                  Buying Price (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={editBuyingPrice}
                  onChange={(e) => setEditBuyingPrice(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
                />
              </div>

              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                >
                  Price (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
                  required
                />
              </div>

              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                >
                  Old Price (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editOldPrice}
                  onChange={(e) => setEditOldPrice(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
                />
              </div>

              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                >
                  Stock Qty
                </label>
                <input
                  type="number"
                  min={0}
                  value={editStock}
                  onChange={(e) => setEditStock(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono tabular-nums outline-none ${ui.inputBg}`}
                />
              </div>
            </div>

            {/* Badge & Category-Specific Attributes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                >
                  Badge
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hot, New, Save 15%"
                  value={editBadge}
                  onChange={(e) => setEditBadge(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
                />
              </div>

              {editCategory === "fashion" &&
              isGarmentOrFootwearWithSizes(editSubCategory) ? (
                <div>
                  <label
                    className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                  >
                    {isFootwearSubCategory(editSubCategory)
                      ? "Shoe Sizes (40, 41, 42...)"
                      : "Sizes (M, L, XL...)"}
                  </label>
                  <input
                    type="text"
                    value={editSizesText}
                    onChange={(e) => setEditSizesText(e.target.value)}
                    className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
                  />
                </div>
              ) : editCategory === "gadget" ? (
                <div>
                  <label
                    className={`block text-xs font-medium mb-1 ${ui.textSecondary}`}
                  >
                    Specs
                  </label>
                  <input
                    type="text"
                    value={editSpecs}
                    onChange={(e) => setEditSpecs(e.target.value)}
                    className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
                  />
                </div>
              ) : null}
            </div>

            {/* Colors & Presets */}
            <div
              className={`space-y-2 border rounded-lg p-3 ${ui.subCardBg} ${ui.divider}`}
            >
              <label
                className={`flex items-center gap-1.5 text-xs font-semibold ${ui.textSecondary}`}
              >
                <Palette className={`w-3.5 h-3.5 ${ui.textMuted}`} />
                Available Colors
              </label>
              <input
                type="text"
                placeholder="e.g. Black, White, Silver"
                value={editColorsText}
                onChange={(e) => setEditColorsText(e.target.value)}
                className={`w-full border rounded-lg px-3 py-1.5 text-xs sm:text-sm outline-none ${ui.inputBg}`}
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {QUICK_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setEditColorsText((prev) =>
                        appendPresetToText(prev, preset)
                      )
                    }
                    className={`text-[11px] font-medium border px-2 py-0.5 rounded cursor-pointer ${ui.secondaryBtn}`}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Variant Stock Map & Flash Sale */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`border rounded-lg p-3 space-y-1.5 ${ui.subCardBg} ${ui.divider}`}
              >
                <label
                  className={`block text-[11px] font-semibold ${ui.textSecondary}`}
                >
                  Variant Stock Map
                </label>
                <input
                  type="text"
                  placeholder="e.g. M:5, L:8, Black:4"
                  value={editVariantStockText}
                  onChange={(e) => setEditVariantStockText(e.target.value)}
                  className={`w-full border rounded-lg px-2.5 py-1.5 text-xs font-mono outline-none ${ui.inputBg}`}
                />
                <p className={`text-[10px] ${ui.textMuted}`}>
                  Format: Variant:Qty separated by commas
                </p>
              </div>

              <div
                className={`border rounded-lg p-3 space-y-2 ${ui.subCardBg} ${ui.divider}`}
              >
                <label
                  className={`flex items-center gap-2 text-xs font-semibold cursor-pointer ${ui.textPrimary}`}
                >
                  <input
                    type="checkbox"
                    checked={editFlashSaleEnabled}
                    onChange={(e) => setEditFlashSaleEnabled(e.target.checked)}
                    className="rounded cursor-pointer"
                  />
                  Flash Sale Offer Active
                </label>
                {editFlashSaleEnabled && (
                  <input
                    type="datetime-local"
                    value={editFlashSaleEndsAt}
                    onChange={(e) => setEditFlashSaleEndsAt(e.target.value)}
                    className={`w-full border rounded-lg px-2.5 py-1.5 text-xs font-mono outline-none ${ui.inputBg}`}
                  />
                )}
              </div>
            </div>

            {/* Product Photos */}
            <div
              className={`border rounded-lg p-3 space-y-2.5 ${ui.subCardBg} ${ui.divider}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold flex items-center gap-1.5 ${ui.textPrimary}`}
                >
                  <Images className="w-3.5 h-3.5" />
                  Product Photos ({editImagesList.length})
                </span>
                <input
                  ref={editFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleMultipleFilesChange(e, "edit")}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={processingImage}
                  onClick={() => editFileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1 border px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.secondaryBtn}`}
                >
                  <Upload className="w-3 h-3" />
                  {processingImage ? "Processing..." : "+ Add Photos"}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Paste image URL & click Add..."
                  value={editImageUrlInput}
                  onChange={(e) => setEditImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddImageUrl("edit");
                    }
                  }}
                  className={`flex-1 border rounded-lg px-3 py-1.5 text-xs outline-none ${ui.inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => handleAddImageUrl("edit")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${ui.primaryBtn}`}
                >
                  Add
                </button>
              </div>

              {editImagesList.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                  {editImagesList.map((imgSrc, idx) => (
                    <div
                      key={`${imgSrc.slice(0, 24)}-${idx}`}
                      className={`relative rounded-lg overflow-hidden border aspect-square ${ui.cardBg} ${ui.divider}`}
                    >
                      <img
                        src={imgSrc}
                        alt={`Edit preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 ? (
                        <span
                          className={`absolute top-1 left-1 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${ui.primaryBtn}`}
                        >
                          Main
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMakePrimaryImage(idx, "edit")}
                          className="absolute bottom-1 left-1 bg-black/80 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Set Main
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImageAt(idx, "edit")}
                        aria-label="Remove photo"
                        className="absolute top-1 right-1 w-5 h-5 rounded bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label
                className={`block text-xs font-medium ${ui.textSecondary}`}
              >
                Description
              </label>
              <textarea
                rows={2}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-xs sm:text-sm outline-none ${ui.inputBg}`}
              />
            </div>

            {/* Footer Actions */}
            <div
              className={`flex items-center justify-end gap-2 pt-3 border-t ${ui.divider}`}
            >
              <button
                type="button"
                disabled={savingEdit || processingImage}
                onClick={() => setEditingProduct(null)}
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.secondaryBtn}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit || processingImage}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer ${ui.primaryBtn}`}
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
      </div>
  );
}