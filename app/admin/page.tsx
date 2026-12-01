"use client";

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
} from "lucide-react";

interface ProductItem {
  _id: string;
  name: string;
  category: string;
  subCategory?: string;
  price: number;
  oldPrice?: number;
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
  | "orders"
  | "courier"
  | "products"
  | "customers"
  | "users"
  | "subscribers"
  | "reviews"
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
  permissions: Record<StaffPermissionKey, boolean>;
}

type AdminSection =
  | "overview"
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
const BRAND_TAGLINE = "ELEVATE YOUR EVERYDAY";
const SUPPORT_EMAIL = "maveron.store@gmail.com";
const LOGO_SRC = "/images/maveron-logo.png";
const REGISTERED_ACCOUNTS_KEY = "maveron_registered_accounts";
const CUSTOMER_PROFILE_KEY = "maveron_user";
const THEME_STORAGE_KEY = "fg_admin_theme_mode";
const SECTION_STORAGE_KEY = "fg_admin_active_section";
const ACTIVITY_STORAGE_KEY = "fg_admin_activity_timeline";
const STAFFS_STORAGE_KEY = "fg_admin_staff_accounts";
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

const STAFF_PERMISSION_LABELS: { key: StaffPermissionKey; label: string }[] = [
  { key: "orders", label: "Orders & TrxID" },
  { key: "courier", label: "Courier Control" },
  { key: "products", label: "Products & Stock" },
  { key: "customers", label: "Customers" },
  { key: "users", label: "Users Activity" },
  { key: "subscribers", label: "Subscribers Mail" },
  { key: "reviews", label: "Reviews" },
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
    permissions: {
      orders: true,
      courier: true,
      products: true,
      customers: false,
      users: false,
      subscribers: false,
      reviews: true,
      settings: false,
    },
  },
];

const DEFAULT_COUPONS: CouponItem[] = [
  {
    id: "cpn-maveron10",
    code: "MAVERON10",
    type: "percent",
    value: 10,
    minOrderAmount: 999,
    maxDiscount: 500,
    active: true,
    usedCount: 0,
    description: "10% off on orders above ৳999",
  },
  {
    id: "cpn-welcome100",
    code: "WELCOME100",
    type: "fixed",
    value: 100,
    minOrderAmount: 1499,
    active: true,
    usedCount: 0,
    description: "Flat ৳100 discount on orders above ৳1,499",
  },
];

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

  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [salesPeriodTab, setSalesPeriodTab] = useState<SalesPeriodTab>("daily");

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
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [bookingOrderId, setBookingOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [packingSlipOrder, setPackingSlipOrder] = useState<OrderItem | null>(
    null
  );
  const [courierDrafts, setCourierDrafts] = useState<
    Record<string, { courierName: string; trackingCode: string }>
  >({});
  const [courierSearch, setCourierSearch] = useState("");
  const [courierPartnerFilter, setCourierPartnerFilter] = useState("All");
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<
    string | null
  >(null);

  // User Activity Modal State
  const [selectedUserActivity, setSelectedUserActivity] =
    useState<LoggedInUserRecord | null>(null);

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

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const showToast = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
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
      return Boolean(activeStaffProfile.permissions[perm]);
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
          setStaffAccounts(parsedStaffs);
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

  // Coupon CRUD & Storefront Sync Handlers (Synced with MongoDB /api/admin/coupons)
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

    setSavingCoupon(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          code: cleanedCode,
          discountType: apiDiscountType,
          discountValue: finalValue,
          minOrderAmount: minOrder,
          maxDiscountAmount: maxDisc,
          usageLimit: uLimit,
          expiresAt: couponExpiresAtInput || null,
          isActive: true,
        }),
      });

      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "কুপন ডাটাবেজে সেভ করা যায়নি"));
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
            couponDescInput.trim() ||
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
      showToast("কুপন সেভ করতে সমস্যা হয়েছে");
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
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, isActive: nextActive }),
      });
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "কুপন স্ট্যাটাস আপডেট হয়নি"));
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
      showToast("কুপন স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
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
          credentials: "include",
        }
      );
      const data = await safeParseJson(res);
      if (!res.ok || !data.success) {
        showToast(String(data.message || "কুপন ডিলিট হয়নি"));
        return;
      }

      const nextCoupons = coupons.filter((c) => c.id !== id);
      setCoupons(nextCoupons);
      appendActivityLog("Audit", `Deleted coupon "${target.code}" & synced`);
      await broadcastStorefrontSync(deliverySettings, nextCoupons, true);
    } catch (err) {
      console.error("Delete coupon error:", err);
      showToast("কুপন ডিলিট করতে সমস্যা হয়েছে");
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
      // Load latest staff accounts list from localStorage & API for accurate credential/status matching
      let currentStaffPool: StaffAccountItem[] = [...staffAccounts];
      try {
        const rawLocalStaffs = localStorage.getItem(STAFFS_STORAGE_KEY);
        if (rawLocalStaffs) {
          const parsedLocal = JSON.parse(rawLocalStaffs);
          if (Array.isArray(parsedLocal) && parsedLocal.length > 0) {
            currentStaffPool = parsedLocal;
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
          setAuthError("আপনার স্টাফ অ্যাকাউন্টটি Suspended করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।");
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

          // Update lastActiveAt & sync matched staff profile into state
          const nowIso = new Date().toISOString();
          const updatedStaffPool = currentStaffPool.map((st) =>
            st.email.trim().toLowerCase() === resolvedEmail
              ? {
                  ...st,
                  lastActiveAt: nowIso,
                  ...(userObj?.permissions &&
                  typeof userObj.permissions === "object"
                    ? {
                        permissions: {
                          ...st.permissions,
                          ...(userObj.permissions as Record<
                            StaffPermissionKey,
                            boolean
                          >),
                        },
                      }
                    : {}),
                }
              : st
          );

          if (
            !updatedStaffPool.some(
              (st) => st.email.trim().toLowerCase() === resolvedEmail
            )
          ) {
            const serverPerms =
              userObj?.permissions && typeof userObj.permissions === "object"
                ? (userObj.permissions as Record<StaffPermissionKey, boolean>)
                : {
                    orders: true,
                    courier: true,
                    products: true,
                    customers: false,
                    users: false,
                    subscribers: false,
                    reviews: true,
                    settings: false,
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
          try {
            localStorage.setItem(
              STAFFS_STORAGE_KEY,
              JSON.stringify(updatedStaffPool)
            );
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

          // Ensure staff lands on an allowed section
          const activeProfile = updatedStaffPool.find(
            (st) => st.email.trim().toLowerCase() === resolvedEmail
          );
          const candidateSec = readPersistedSectionFromBrowser();
          const allowedSec =
            candidateSec === "overview" ||
            candidateSec === "activity" ||
            (candidateSec !== "sales" &&
              candidateSec !== "staffs" &&
              activeProfile?.permissions?.[
                candidateSec as StaffPermissionKey
              ])
              ? candidateSec
              : "overview";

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
        // Admin Mode (Password only, no email field sent)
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

    const payload = {
      name: editName.trim(),
      category: editCategory,
      subCategory: editSubCategory,
      price: nextPriceNum,
      oldPrice: editOldPrice ? Number(editOldPrice) : undefined,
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
      description: editDescription.trim(),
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
      permissions: {
        orders: true,
        courier: true,
        products: true,
        customers: false,
        users: false,
        subscribers: false,
        reviews: true,
        settings: false,
      },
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
                ? { ...s, password: newStaffPassword }
                : s
            );
            setStaffAccounts(syncedList);
            try {
              localStorage.setItem(
                STAFFS_STORAGE_KEY,
                JSON.stringify(syncedList)
              );
            } catch {
              // ignore
            }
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
      try {
        localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(nextList));
      } catch {
        // ignore
      }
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
            try {
              localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(synced));
            } catch {
              // ignore
            }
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
          try {
            localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(nextList));
          } catch {
            // ignore
          }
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

  const handleToggleStaffPermission = (
    staffId: string,
    permKey: StaffPermissionKey
  ) => {
    let changedLabel = "";
    let updatedStaffRecord: StaffAccountItem | null = null;
    const nextList = staffAccounts.map((st) => {
      if (st.id !== staffId) return st;
      const nextVal = !st.permissions[permKey];
      changedLabel = `${st.name}: ${permKey.toUpperCase()} access ${
        nextVal ? "GRANTED" : "REVOKED"
      }`;
      const nextStaff = {
        ...st,
        permissions: {
          ...st.permissions,
          [permKey]: nextVal,
        },
      };
      updatedStaffRecord = nextStaff;
      return nextStaff;
    });
    setStaffAccounts(nextList);
    try {
      localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }

    if (updatedStaffRecord && !staffsEndpointMissingRef.current) {
      fetch("/api/staffs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: (updatedStaffRecord as StaffAccountItem).id,
          email: (updatedStaffRecord as StaffAccountItem).email,
          permissions: (updatedStaffRecord as StaffAccountItem).permissions,
        }),
      })
        .then((res) => {
          if (res.status === 404) {
            staffsEndpointMissingRef.current = true;
          }
        })
        .catch(() => {});
    }

    if (changedLabel) {
      appendActivityLog("Audit", `Staff permission updated — ${changedLabel}`);
      showToast(changedLabel);
    }
  };

  const handleToggleStaffActive = (staffId: string) => {
    let updatedStaffRecord: StaffAccountItem | null = null;
    const nextList = staffAccounts.map((st) => {
      if (st.id !== staffId) return st;
      const nextStaff = { ...st, active: !st.active };
      updatedStaffRecord = nextStaff;
      return nextStaff;
    });
    setStaffAccounts(nextList);
    try {
      localStorage.setItem(STAFFS_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }

    if (updatedStaffRecord && !staffsEndpointMissingRef.current) {
      fetch("/api/staffs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: (updatedStaffRecord as StaffAccountItem).id,
          email: (updatedStaffRecord as StaffAccountItem).email,
          active: (updatedStaffRecord as StaffAccountItem).active,
        }),
      })
        .then((res) => {
          if (res.status === 404) {
            staffsEndpointMissingRef.current = true;
          }
        })
        .catch(() => {});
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
    };
  }, [orders, salesPeriodTab, currentDate]);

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

          {/* Admin & Staff Switch Tabs */}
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
    adminOnly?: boolean;
    requiredPerm?: StaffPermissionKey;
  }[] = [
    {
      key: "overview",
      label: "Dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      key: "sales",
      label: "Sales",
      icon: <BarChart3 className="w-4 h-4" />,
      adminOnly: true,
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
      requiredPerm: "settings",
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
      adminOnly: true,
    },
    {
      key: "activity",
      label: "Timeline",
      icon: <Activity className="w-4 h-4" />,
      badge: activityLogs.length,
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
    if (item.adminOnly) return false;
    if (item.requiredPerm) return hasPermission(item.requiredPerm);
    return true;
  });

  const handleSelectSection = (sec: AdminSection) => {
    const targetNav = allNavItems.find((n) => n.key === sec);
    if (adminRole === "staff") {
      if (targetNav?.adminOnly) {
        showToast("এই সেকশনটি শুধুমাত্র Store Owner / Admin-এর জন্য");
        return;
      }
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
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #packing-slip-print-area,
          #packing-slip-print-area * {
            visibility: visible !important;
          }
          #packing-slip-print-area {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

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

      <div className="flex-1 flex min-w-0">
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
                    className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${ui.textMuted}`}
                  >
                    {BRAND_TAGLINE}
                  </p>
                  <h2
                    className={`text-lg font-bold tracking-wider leading-tight ${ui.textPrimary}`}
                  >
                    {deliverySettings.storeName || BRAND_NAME}
                  </h2>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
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

            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = activeSection === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectSection(item.key)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm cursor-pointer ${
                      isActive ? ui.navActive : ui.navIdle
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {typeof item.badge === "number" && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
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
          </div>

          <div className={`space-y-2 pt-4 border-t ${ui.divider}`}>
            <Link
              href="/"
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ${ui.navIdle}`}
            >
              <span>Open Live Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                isDay
                  ? "text-rose-700 hover:bg-rose-50"
                  : "text-rose-400 hover:bg-rose-950/50"
              }`}
            >
              <LogOut className="w-4 h-4" />
              Logout ({adminActorName})
            </button>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex bg-black/60">
            <aside
              className={`w-64 h-full p-4 flex flex-col justify-between overflow-y-auto border-r ${ui.sidebarBg}`}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between px-1">
                  <div>
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-wider ${ui.textMuted}`}
                    >
                      Admin ({adminRole})
                    </p>
                    <h2
                      className={`text-base font-bold tracking-wider ${ui.textPrimary}`}
                    >
                      {deliverySettings.storeName || BRAND_NAME}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className={`p-1.5 rounded-lg cursor-pointer ${ui.navIdle}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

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
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm cursor-pointer ${
                          isActive ? ui.navActive : ui.navIdle
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          {item.icon}
                          {item.label}
                        </span>
                        {typeof item.badge === "number" && (
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ui.mutedInputBg}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className={`space-y-2 pt-3 border-t ${ui.divider}`}>
                <Link
                  href="/"
                  className={`block px-3 py-2 rounded-xl text-xs font-medium ${ui.navIdle}`}
                >
                  Open Live Store →
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    isDay
                      ? "text-rose-700 hover:bg-rose-50"
                      : "text-rose-400 hover:bg-rose-950/50"
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                  Logout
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
                    ? "Staffs Activity & Access"
                    : activeSection === "coupons"
                    ? "Coupons & Storefront Sync"
                    : activeSection}
                </h1>
                <span
                  className={`hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase ${ui.secondaryBtn}`}
                >
                  {adminRole}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`hidden sm:flex items-center border rounded-xl px-3 py-1.5 w-48 md:w-60 ${ui.mutedInputBg}`}
              >
                <Search className={`w-4 h-4 mr-2 shrink-0 ${ui.textMuted}`} />
                <input
                  type="text"
                  placeholder="Search orders, TrxID, users..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className={`bg-transparent text-xs sm:text-sm outline-none w-full ${ui.textPrimary} placeholder:${ui.textMuted}`}
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch("")}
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
                title="Sync coupons, pricing & settings to main storefront"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.secondaryBtn}`}
              >
                <Radio
                  className={`w-3.5 h-3.5 ${
                    syncingStorefront ? "animate-pulse" : "text-emerald-400"
                  }`}
                />
                <span>{syncingStorefront ? "Syncing..." : "Sync Store"}</span>
              </button>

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
                title="Refresh data"
                className={`p-2 rounded-xl border cursor-pointer ${ui.secondaryBtn}`}
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`}
                />
              </button>

              <Link
                href="/"
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs ${ui.primaryBtn}`}
              >
                Store <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </header>

          {/* Main Content Body */}
          <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
            {/* 4 Key Stats Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
              <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                <p className={`text-xs font-medium ${ui.textMuted}`}>
                  Today&apos;s Orders &amp; Revenue
                </p>
                <p
                  className={`text-xl sm:text-2xl font-bold mt-1 ${ui.textPrimary}`}
                >
                  ৳{salesReport.dailyRevenue.toLocaleString()}{" "}
                  <span className={`text-xs font-semibold ${ui.textMuted}`}>
                    ({salesReport.dailyCount})
                  </span>
                </p>
                <p
                  className={`text-[11px] font-medium mt-1 ${
                    isDay ? "text-emerald-700" : "text-emerald-400"
                  }`}
                >
                  Total: ৳{stats.revenue.toLocaleString()} • Month: ৳
                  {salesReport.monthlyRevenue.toLocaleString()}
                </p>
              </div>

              <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                <p className={`text-xs font-medium ${ui.textMuted}`}>
                  Pending / Courier Dispatch
                </p>
                <p
                  className={`text-xl sm:text-2xl font-bold mt-1 ${ui.textPrimary}`}
                >
                  {stats.pendingCount}{" "}
                  <span className={`text-xs font-semibold ${ui.textMuted}`}>
                    / {stats.dispatchedCount} shipped
                  </span>
                </p>
                <p
                  className={`text-[11px] font-medium mt-1 ${
                    isDay ? "text-amber-700" : "text-amber-400"
                  }`}
                >
                  {stats.deliveredCount} delivered
                </p>
              </div>

              <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                <p className={`text-xs font-medium ${ui.textMuted}`}>
                  Active Coupons &amp; Low Stock
                </p>
                <p
                  className={`text-xl sm:text-2xl font-bold mt-1 ${
                    stats.lowStockCount > 0
                      ? isDay
                        ? "text-rose-700"
                        : "text-rose-400"
                      : ui.textPrimary
                  }`}
                >
                  {stats.activeCouponsCount} coupons{" "}
                  <span className={`text-xs font-semibold ${ui.textMuted}`}>
                    • {stats.lowStockCount} low stock
                  </span>
                </p>
                <p className={`text-[11px] font-medium mt-1 ${ui.textMuted}`}>
                  Sync v{deliverySettings.syncVersion || 1} • {products.length}{" "}
                  items
                </p>
              </div>

              <div className={`p-4 sm:p-5 rounded-2xl border ${ui.cardBg}`}>
                <p className={`text-xs font-medium ${ui.textMuted}`}>
                  Monthly Revenue &amp; Users
                </p>
                <p
                  className={`text-xl sm:text-2xl font-bold mt-1 ${
                    isDay ? "text-emerald-700" : "text-emerald-400"
                  }`}
                >
                  ৳{salesReport.monthlyRevenue.toLocaleString()}
                </p>
                <p className={`text-[11px] font-medium mt-1 ${ui.textMuted}`}>
                  {loggedInUsers.length} users • {subscribers.length} subscribers
                </p>
              </div>
            </div>

            {/* OVERVIEW SECTION */}
            {activeSection === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div
                    className={`lg:col-span-7 p-5 rounded-2xl border space-y-4 ${ui.cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p
                          className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                        >
                          Sales Snapshot
                        </p>
                        <h2
                          className={`text-base sm:text-lg font-bold flex items-center gap-1.5 ${ui.textPrimary}`}
                        >
                          <TrendingUp className="w-4 h-4" />
                          Recent Active Orders Value
                        </h2>
                      </div>
                      {adminRole === "admin" && (
                        <button
                          type="button"
                          onClick={() => handleSelectSection("sales")}
                          className={`text-xs font-semibold border px-3 py-1 rounded-full cursor-pointer ${ui.secondaryBtn}`}
                        >
                          Full Sales Report →
                        </button>
                      )}
                    </div>

                    {stats.recentSeries.length === 0 ? (
                      <p
                        className={`text-xs py-10 text-center ${ui.textMuted}`}
                      >
                        এখনো কোনো সক্রিয় অর্ডার ডাটা নেই।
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
                                className={`text-[10px] font-semibold ${ui.textSecondary}`}
                              >
                                ৳{pt.amount}
                              </span>
                              <div
                                style={{ height: `${heightPct}%` }}
                                className={`w-full max-w-[38px] rounded-t-xl ${ui.barFill}`}
                              />
                              <span
                                className={`text-[11px] font-medium ${ui.textMuted}`}
                              >
                                {pt.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div
                    className={`lg:col-span-5 p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${ui.cardBg}`}
                  >
                    <div>
                      <p
                        className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                      >
                        Catalog Mix (7 Categories)
                      </p>
                      <h2
                        className={`text-base sm:text-lg font-bold mt-0.5 ${ui.textPrimary}`}
                      >
                        Products by Category
                      </h2>
                    </div>

                    <div className="space-y-2.5">
                      {stats.categoryCounts.map((cat) => (
                        <div key={cat.label}>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span className={ui.textSecondary}>
                              {cat.label}
                            </span>
                            <span className={ui.textMuted}>
                              {cat.count} items
                            </span>
                          </div>
                          <div
                            className={`w-full h-2 rounded-full overflow-hidden ${ui.barTrack}`}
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
                      className={`pt-2 border-t flex items-center justify-between text-xs ${ui.divider}`}
                    >
                      <span className={ui.textMuted}>
                        Auto-stock on Confirm/Deliver:
                      </span>
                      <span
                        className={`font-semibold ${
                          autoDeductStock
                            ? isDay
                              ? "text-emerald-700"
                              : "text-emerald-400"
                            : ui.textMuted
                        }`}
                      >
                        {autoDeductStock ? "Enabled" : "Off"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Activity Timeline Preview on Overview */}
                <div className={`p-5 rounded-2xl border space-y-4 ${ui.cardBg}`}>
                  <div className="flex items-center justify-between">
                    <h2
                      className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                    >
                      <Clock className="w-4 h-4" />
                      Recent Activity Timeline (Login, Checkout, Order, Review)
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectSection("activity")}
                      className={`text-xs font-semibold hover:underline cursor-pointer ${ui.textSecondary}`}
                    >
                      Full Timeline →
                    </button>
                  </div>

                  {activityLogs.length === 0 ? (
                    <p className={`text-sm py-4 text-center ${ui.textMuted}`}>
                      কোনো সাম্প্রতিক অ্যাক্টিভিটি লগ নেই।
                    </p>
                  ) : (
                    <div className={`divide-y ${ui.divider}`}>
                      {activityLogs.slice(0, 5).map((act) => (
                        <div
                          key={act.id}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-bold px-2 py-0.5 rounded-full border shrink-0 ${ui.secondaryBtn}`}
                            >
                              {act.type}
                            </span>
                            <span
                              className={`font-semibold truncate ${ui.textPrimary}`}
                            >
                              {act.actor}
                            </span>
                            <span className={`truncate ${ui.textMuted}`}>
                              — {act.detail}
                            </span>
                          </div>
                          <span className={`font-mono shrink-0 ${ui.textMuted}`}>
                            {formatDateTimeBD(act.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`p-5 rounded-2xl border space-y-4 ${ui.cardBg}`}>
                  <div className="flex items-center justify-between">
                    <h2
                      className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}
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
                    <p className={`text-sm py-4 text-center ${ui.textMuted}`}>
                      কোনো অর্ডার নেই।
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
                                    {ord.paymentVerified ? "Verified" : "Pending"}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span
                                className={`text-sm font-bold ${ui.textPrimary}`}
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

            {/* SALES SECTION */}
            {activeSection === "sales" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div
                    onClick={() => setSalesPeriodTab("daily")}
                    className={`p-5 rounded-2xl border cursor-pointer ${
                      ui.cardBg
                    } ${
                      salesPeriodTab === "daily"
                        ? isDay
                          ? "border-slate-700 ring-2 ring-slate-300"
                          : "border-zinc-400 ring-2 ring-zinc-700/60"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                      >
                        Daily Sales (আজকের বিক্রি)
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          isDay
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                        }`}
                      >
                        {salesReport.dailyCount} orders
                      </span>
                    </div>
                    <p
                      className={`text-2xl sm:text-3xl font-bold mt-2 ${ui.textPrimary}`}
                    >
                      ৳{salesReport.dailyRevenue.toLocaleString()}
                    </p>
                    <p className={`text-xs mt-1.5 ${ui.textMuted}`}>
                      Units sold today:{" "}
                      <strong className={ui.textSecondary}>
                        {salesReport.dailyUnits}
                      </strong>
                    </p>
                  </div>

                  <div
                    onClick={() => setSalesPeriodTab("monthly")}
                    className={`p-5 rounded-2xl border cursor-pointer ${
                      ui.cardBg
                    } ${
                      salesPeriodTab === "monthly"
                        ? isDay
                          ? "border-slate-700 ring-2 ring-slate-300"
                          : "border-zinc-400 ring-2 ring-zinc-700/60"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                      >
                        Monthly Sales (চলতি মাসের বিক্রি)
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ui.mutedInputBg}`}
                      >
                        {salesReport.monthlyCount} orders
                      </span>
                    </div>
                    <p
                      className={`text-2xl sm:text-3xl font-bold mt-2 ${ui.textPrimary}`}
                    >
                      ৳{salesReport.monthlyRevenue.toLocaleString()}
                    </p>
                    <p className={`text-xs mt-1.5 ${ui.textMuted}`}>
                      Units sold this month:{" "}
                      <strong className={ui.textSecondary}>
                        {salesReport.monthlyUnits}
                      </strong>
                    </p>
                  </div>

                  <div
                    onClick={() => setSalesPeriodTab("yearly")}
                    className={`p-5 rounded-2xl border cursor-pointer ${
                      ui.cardBg
                    } ${
                      salesPeriodTab === "yearly"
                        ? isDay
                          ? "border-slate-700 ring-2 ring-slate-300"
                          : "border-zinc-400 ring-2 ring-zinc-700/60"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wider ${ui.textMuted}`}
                      >
                        Yearly Sales (চলতি বছরের বিক্রি)
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          isDay
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                        }`}
                      >
                        {salesReport.yearlyCount} orders
                      </span>
                    </div>
                    <p
                      className={`text-2xl sm:text-3xl font-bold mt-2 ${ui.textPrimary}`}
                    >
                      ৳{salesReport.yearlyRevenue.toLocaleString()}
                    </p>
                    <p className={`text-xs mt-1.5 ${ui.textMuted}`}>
                      Units sold this year:{" "}
                      <strong className={ui.textSecondary}>
                        {salesReport.yearlyUnits}
                      </strong>{" "}
                      • All-time: ৳{salesReport.allTimeRevenue.toLocaleString()}
                    </p>
                  </div>
                </div>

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
                        {salesPeriodTab} Sales Detailed Report
                      </h2>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        Cancelled ও Returned অর্ডার বাদ দিয়ে প্রকৃত বিক্রির হিসাব দেখানো হচ্ছে।
                      </p>
                    </div>

                    <div
                      className={`inline-flex rounded-xl p-1 border self-start sm:self-auto ${ui.mutedInputBg}`}
                    >
                      {(["daily", "monthly", "yearly"] as SalesPeriodTab[]).map(
                        (tab) => (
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
                        )
                      )}
                    </div>
                  </div>

                  <div
                    className={`grid grid-cols-2 sm:grid-cols-4 gap-3 border rounded-2xl p-4 ${ui.subCardBg}`}
                  >
                    <div>
                      <p className={`text-[11px] font-medium ${ui.textMuted}`}>
                        Selected Period Revenue
                      </p>
                      <p
                        className={`text-base sm:text-lg font-bold mt-0.5 ${ui.textPrimary}`}
                      >
                        ৳{salesReport.periodRevenue.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[11px] font-medium ${ui.textMuted}`}>
                        Valid Orders
                      </p>
                      <p
                        className={`text-base sm:text-lg font-bold mt-0.5 ${ui.textSecondary}`}
                      >
                        {salesReport.periodOrders.length}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[11px] font-medium ${ui.textMuted}`}>
                        Total Items Sold
                      </p>
                      <p
                        className={`text-base sm:text-lg font-bold mt-0.5 ${
                          isDay ? "text-emerald-700" : "text-emerald-400"
                        }`}
                      >
                        {salesReport.periodUnits}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[11px] font-medium ${ui.textMuted}`}>
                        Avg. Order Value
                      </p>
                      <p
                        className={`text-base sm:text-lg font-bold mt-0.5 ${ui.textPrimary}`}
                      >
                        ৳{salesReport.avgOrderValue.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {salesReport.periodOrders.length === 0 ? (
                    <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                      এই {salesPeriodTab} সময়ে এখনো কোনো সফল বা সক্রিয় অর্ডার নেই।
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr
                            className={`border-b ${ui.divider} ${ui.textMuted}`}
                          >
                            <th className="py-2.5 px-3 font-semibold">Date</th>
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
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadgeStyle(
                                      ord.status || "Pending",
                                      isDay
                                    )}`}
                                  >
                                    {ord.status || "Pending"}
                                  </span>
                                </td>
                                <td
                                  className={`py-3 px-3 font-bold text-right whitespace-nowrap ${ui.textPrimary}`}
                                >
                                  ৳{Number(ord.totalAmount).toLocaleString()}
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
                <div
                  className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.cardBg}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h3
                        className={`text-sm sm:text-base font-bold flex items-center gap-2 ${ui.textPrimary}`}
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        TrxID Cross-Check &amp; Payment Verification
                      </h3>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        bKash / Nagad / Rocket মেসেজের TrxID বা সেন্ডার নম্বর বসিয়ে ক্রস-চেক ও ভেরিফাই করুন।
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
                          placeholder="Paste TrxID or Sender Number..."
                          value={trxLookupInput}
                          onChange={(e) => setTrxLookupInput(e.target.value)}
                          className={`bg-transparent text-xs sm:text-sm font-mono outline-none w-full ${ui.textPrimary}`}
                        />
                        {trxLookupInput && (
                          <button
                            type="button"
                            onClick={() => setTrxLookupInput("")}
                            className={`cursor-pointer ${ui.textMuted}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {trxLookupInput.trim() && (
                    <div
                      className={`rounded-xl border p-3 space-y-2 ${ui.subCardBg}`}
                    >
                      {trxMatchedOrders.length === 0 ? (
                        <div className="flex items-center gap-2 text-xs text-rose-400 font-semibold">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>
                            &ldquo;{trxLookupInput}&rdquo; TrxID-র সাথে কোনো অর্ডার মেলেনি!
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
                                <p className={`font-bold ${ui.textPrimary}`}>
                                  Match Found: #{mOrd._id.slice(-6)} —{" "}
                                  {mOrd.customerName} ({mOrd.phone})
                                </p>
                                <p className={ui.textSecondary}>
                                  Method: <strong>{mPay.method}</strong> |
                                  TrxID:{" "}
                                  <strong className="font-mono">
                                    {mPay.trxId || "N/A"}
                                  </strong>{" "}
                                  {mPay.senderNumber
                                    ? `| From: ${mPay.senderNumber}`
                                    : ""}{" "}
                                  | Advance: ৳{mPay.advancePaid} | Total: ৳
                                  {Number(mOrd.totalAmount).toLocaleString()}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleTogglePaymentVerified(mOrd, true)
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                                    mOrd.paymentVerified
                                      ? isDay
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                        : "bg-emerald-950 text-emerald-300 border border-emerald-700"
                                      : ui.primaryBtn
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {mOrd.paymentVerified
                                    ? "Verified ✓"
                                    : "Verify & Approve TrxID"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(mOrd)}
                                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                >
                                  Inspect
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                <div
                  className={`p-4 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                        Customer Orders ({filteredOrders.length})
                      </h2>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        Pipeline: Pending → Confirmed → Packed → Shipped → Delivered / Returned / Cancelled
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div
                        className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
                      >
                        <Search className={`w-4 h-4 mr-2 ${ui.textMuted}`} />
                        <input
                          type="text"
                          placeholder="Phone, ID or TrxID..."
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          className={`bg-transparent text-xs sm:text-sm outline-none w-full sm:w-52 ${ui.textPrimary}`}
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
                    <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                      Loading orders...
                    </p>
                  ) : filteredOrders.length === 0 ? (
                    <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                      কোনো অর্ডার পাওয়া যায়নি।
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {filteredOrders.map((order) => {
                        const pay = extractPaymentInfo(order.address);
                        const wallet = isWalletMethod(pay.method);
                        const isStockDeducted = deductedOrderIds.includes(
                          order._id
                        );

                        return (
                          <div
                            key={order._id}
                            className={`border rounded-2xl p-4 space-y-3.5 ${ui.subCardBg}`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(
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
                                    title="Click to cross-check & verify payment"
                                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border cursor-pointer ${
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
                                    {pay.trxId ? ` • TrxID: ${pay.trxId}` : ""} •{" "}
                                    {order.paymentVerified
                                      ? "Verified ✓"
                                      : "Unverified"}
                                  </button>

                                  {order.courierTrackingCode && (
                                    <span
                                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                    >
                                      {order.courierName || "Courier"}:{" "}
                                      {order.courierTrackingCode}
                                    </span>
                                  )}

                                  {isStockDeducted && (
                                    <span
                                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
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
                                        "Order ID কপি করা হয়েছে"
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 text-[11px] font-mono border px-2 py-0.5 rounded-md cursor-pointer ${ui.secondaryBtn}`}
                                    title="Copy Order ID"
                                  >
                                    <span>ID: {order._id}</span>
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
                                  className={`text-sm font-bold ${ui.textPrimary}`}
                                >
                                  Total: ৳
                                  {Number(order.totalAmount).toLocaleString()}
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
                                    onClick={() => handleDeleteOrder(order._id)}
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
                                    Update Status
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
              <div className="space-y-5">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className={`p-4 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs ${ui.textMuted}`}>Ready to Pack</p>
                    <p className={`text-xl font-bold mt-1 ${ui.textPrimary}`}>
                      {
                        orders.filter(
                          (o) =>
                            o.status === "Confirmed" || o.status === "Packed"
                        ).length
                      }
                    </p>
                  </div>
                  <div className={`p-4 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs ${ui.textMuted}`}>
                      In Transit (Shipped)
                    </p>
                    <p className={`text-xl font-bold mt-1 text-sky-400`}>
                      {orders.filter((o) => o.status === "Shipped").length}
                    </p>
                  </div>
                  <div className={`p-4 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs ${ui.textMuted}`}>Delivered</p>
                    <p className={`text-xl font-bold mt-1 text-emerald-400`}>
                      {stats.deliveredCount}
                    </p>
                  </div>
                  <div className={`p-4 rounded-2xl border ${ui.cardBg}`}>
                    <p className={`text-xs ${ui.textMuted}`}>
                      Returned / Cancelled
                    </p>
                    <p className={`text-xl font-bold mt-1 text-rose-400`}>
                      {
                        orders.filter(
                          (o) =>
                            o.status === "Returned" || o.status === "Cancelled"
                        ).length
                      }
                    </p>
                  </div>
                </div>

                <div
                  className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h2
                        className={`text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                      >
                        <Truck className="w-5 h-5" />
                        Courier Dispatch &amp; Consignment Control (
                        {courierOrders.length})
                      </h2>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        Book SF বা Book Pathao বাটনে ক্লিক করে সরাসরি পার্সেল বুক করুন অথবা কাস্টম ট্র্যাকিং কোড দিয়ে Dispatch করুন।
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
                      >
                        <Search className={`w-4 h-4 mr-2 ${ui.textMuted}`} />
                        <input
                          type="text"
                          placeholder="Tracking ID, Phone, Name..."
                          value={courierSearch}
                          onChange={(e) => setCourierSearch(e.target.value)}
                          className={`bg-transparent text-xs outline-none w-44 ${ui.textPrimary}`}
                        />
                      </div>

                      <select
                        value={courierPartnerFilter}
                        onChange={(e) =>
                          setCourierPartnerFilter(e.target.value)
                        }
                        className={`border rounded-xl px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer ${ui.mutedInputBg}`}
                      >
                        <option value="All">All Couriers</option>
                        <option value="Unassigned">Unassigned Only</option>
                        {COURIER_PARTNERS.map((cp) => (
                          <option key={cp} value={cp}>
                            {cp}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {courierOrders.length === 0 ? (
                    <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                      কোনো কুরিয়ার পার্সেল রেকর্ড পাওয়া যায়নি।
                    </p>
                  ) : (
                    <div className="space-y-3.5">
                      {courierOrders.map((ord) => {
                        const pay = extractPaymentInfo(ord.address);
                        const cDraft = courierDrafts[ord._id] || {
                          courierName:
                            ord.courierName ||
                            deliverySettings.defaultCourier ||
                            "Steadfast Courier",
                          trackingCode: ord.courierTrackingCode || "",
                        };
                        const trackLink = getCourierTrackingUrl(
                          cDraft.courierName,
                          cDraft.trackingCode
                        );
                        const isBookingThis = bookingOrderId === ord._id;
                        const isUpdatingThis = updatingOrderId === ord._id;

                        return (
                          <div
                            key={ord._id}
                            className={`border rounded-2xl p-4 space-y-3 ${ui.subCardBg}`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`font-mono text-xs font-bold ${ui.textSecondary}`}
                                  >
                                    #{ord._id.slice(-6)}
                                  </span>
                                  <span
                                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(
                                      ord.status || "Pending",
                                      isDay
                                    )}`}
                                  >
                                    {ord.status || "Pending"}
                                  </span>
                                  {ord.courierTrackingCode && (
                                    <span
                                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                    >
                                      {ord.courierName || "Courier"}:{" "}
                                      {ord.courierTrackingCode}
                                    </span>
                                  )}
                                  <span
                                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                  >
                                    COD Collectable: ৳
                                    {pay.codDue !== null
                                      ? pay.codDue.toLocaleString()
                                      : Number(
                                          ord.totalAmount
                                        ).toLocaleString()}
                                  </span>
                                </div>
                                <p
                                  className={`text-sm font-bold ${ui.textPrimary}`}
                                >
                                  {ord.customerName} •{" "}
                                  <span className="font-mono">{ord.phone}</span>
                                </p>
                                <p className={`text-xs ${ui.textMuted}`}>
                                  {pay.cleanStreet}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={isBookingThis || isUpdatingThis}
                                  onClick={() =>
                                    handleBookCourierParcel(ord, "SF")
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 ${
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
                                  disabled={isBookingThis || isUpdatingThis}
                                  onClick={() =>
                                    handleBookCourierParcel(ord, "Pathao")
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 ${
                                    isDay
                                      ? "bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300"
                                      : "bg-rose-950/70 hover:bg-rose-900/70 text-rose-300 border-rose-700/70"
                                  }`}
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  {isBookingThis ? "Booking..." : "Book Pathao"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setPackingSlipOrder(ord)}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  Slip
                                </button>

                                {trackLink && (
                                  <a
                                    href={trackLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold ${ui.secondaryBtn}`}
                                  >
                                    Track Parcel
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>

                            <div
                              className={`pt-3 border-t grid grid-cols-1 sm:grid-cols-12 gap-2 items-center ${ui.divider}`}
                            >
                              <div className="sm:col-span-3">
                                <select
                                  value={cDraft.courierName}
                                  onChange={(e) =>
                                    setCourierDrafts((prev) => ({
                                      ...prev,
                                      [ord._id]: {
                                        ...cDraft,
                                        courierName: e.target.value,
                                      },
                                    }))
                                  }
                                  className={`w-full border rounded-xl px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer ${ui.inputBg}`}
                                >
                                  {COURIER_PARTNERS.map((cp) => (
                                    <option key={cp} value={cp}>
                                      {cp}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="sm:col-span-4">
                                <input
                                  type="text"
                                  placeholder="Consignment / Tracking Code"
                                  value={cDraft.trackingCode}
                                  onChange={(e) =>
                                    setCourierDrafts((prev) => ({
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
                                    handleSaveCourierTracking(
                                      ord,
                                      e.target.value
                                    )
                                  }
                                  className={`w-full border rounded-xl px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer ${ui.inputBg}`}
                                >
                                  {ORDER_STATUSES.map((st) => (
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
                <div
                  className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ui.cardBg}`}
                >
                  <div>
                    <h3
                      className={`text-sm sm:text-base font-bold ${ui.textPrimary}`}
                    >
                      Flash Sale &amp; Discount Rule Manager
                    </h3>
                    <p className={`text-xs ${ui.textMuted}`}>
                      স্টোরে অফার প্রোডাক্ট সক্রিয় রাখতে ডিসকাউন্ট পার্সেন্টেজ সেট করে Apply করুন।
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={75}
                      value={flashDiscountInput}
                      onChange={(e) => setFlashDiscountInput(e.target.value)}
                      className={`w-20 border rounded-xl px-3 py-2 text-xs font-bold outline-none ${ui.inputBg}`}
                    />
                    <span className={`text-xs font-bold ${ui.textMuted}`}>%</span>
                    <button
                      type="button"
                      onClick={() => void handleApplyFlashSaleToAll()}
                      className={`px-4 py-2 rounded-xl text-xs cursor-pointer ${ui.primaryBtn}`}
                    >
                      Apply Flash Sale
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <form
                    onSubmit={handleAddProduct}
                    className={`p-5 sm:p-6 rounded-2xl border space-y-3 h-fit ${ui.cardBg}`}
                  >
                    <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                      Add New Product
                    </h2>

                    <input
                      type="text"
                      placeholder="Product Name *"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      required
                    />

                    <div className="space-y-1">
                      <label
                        className={`block text-xs font-medium ${ui.textMuted}`}
                      >
                        Category (Auto-syncs to Storefront) *
                      </label>
                      <select
                        value={subCategory}
                        onChange={(e) => handleSubCategoryChange(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-sm font-medium outline-none cursor-pointer ${ui.inputBg}`}
                      >
                        {STORE_SUBCATEGORIES.map((catLabel) => (
                          <option key={catLabel} value={catLabel}>
                            {catLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="number"
                        placeholder="Price (BDT) *"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                        required
                      />
                      <input
                        type="number"
                        placeholder="Old Price (optional)"
                        value={oldPrice}
                        onChange={(e) => setOldPrice(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Badge (e.g. Best Seller)"
                        value={badge}
                        onChange={(e) => setBadge(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    {category === "fashion" &&
                    isGarmentOrFootwearWithSizes(subCategory) ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          placeholder={
                            isFootwearSubCategory(subCategory)
                              ? "Shoe Sizes (e.g. 40, 41, 42, 43)"
                              : "Sizes (e.g. M, L, XL)"
                          }
                          value={sizesText}
                          onChange={(e) => setSizesText(e.target.value)}
                          className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                        />
                        <p className={`text-[11px] px-1 ${ui.textMuted}`}>
                          {isFootwearSubCategory(subCategory)
                            ? "Footwear size format (40, 41, 42, 43...)"
                            : "Garment size format (M, L, XL...)"}
                        </p>
                      </div>
                    ) : category === "gadget" ? (
                      <input
                        type="text"
                        placeholder="Specs (e.g. 36H Battery • Fast Charge)"
                        value={specs}
                        onChange={(e) => setSpecs(e.target.value)}
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    ) : null}

                    <div
                      className={`space-y-1.5 border rounded-xl p-2.5 ${ui.subCardBg}`}
                    >
                      <label
                        className={`flex items-center gap-1.5 text-xs font-semibold ${ui.textSecondary}`}
                      >
                        <Palette className={`w-3.5 h-3.5 ${ui.textMuted}`} />
                        Available Colors (comma separated)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Black, Silver, Midnight Blue"
                        value={colorsText}
                        onChange={(e) => setColorsText(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {QUICK_COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setColorsText((prev) =>
                                appendPresetToText(prev, preset)
                              )
                            }
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-full border cursor-pointer ${ui.secondaryBtn}`}
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Per-Variant Stock (e.g. M:5, L:8, 42:4)"
                      value={variantStockText}
                      onChange={(e) => setVariantStockText(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-xs outline-none ${ui.inputBg}`}
                    />

                    <div
                      className={`border rounded-xl p-2.5 space-y-2 ${ui.subCardBg}`}
                    >
                      <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                        <span className={ui.textSecondary}>
                          Include in Flash Sale
                        </span>
                        <input
                          type="checkbox"
                          checked={flashSaleEnabled}
                          onChange={(e) => setFlashSaleEnabled(e.target.checked)}
                          className="w-4 h-4 cursor-pointer"
                        />
                      </label>
                      {flashSaleEnabled && (
                        <input
                          type="date"
                          value={flashSaleEndsAt}
                          onChange={(e) => setFlashSaleEndsAt(e.target.value)}
                          className={`w-full border rounded-xl px-3 py-1.5 text-xs outline-none ${ui.inputBg}`}
                        />
                      )}
                    </div>

                    <div
                      className={`space-y-2 border rounded-xl p-3 ${ui.subCardBg}`}
                    >
                      <div className="flex items-center justify-between">
                        <label
                          className={`flex items-center gap-1.5 text-xs font-semibold ${ui.textSecondary}`}
                        >
                          <Images className={`w-3.5 h-3.5 ${ui.textMuted}`} />
                          Product Images ({previewAddImages.length}) *
                        </label>
                        {previewAddImages.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearAllAddImages}
                            className={`text-[11px] font-semibold hover:underline cursor-pointer ${
                              isDay ? "text-rose-700" : "text-rose-400"
                            }`}
                          >
                            Clear All
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="Add Image URL (/images/1.jpg or https://...)"
                          value={imageUrlInput}
                          onChange={(e) => setImageUrlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddImageUrl("add");
                            }
                          }}
                          className={`flex-1 border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddImageUrl("add")}
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${ui.secondaryBtn}`}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          Add
                        </button>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleMultipleFilesChange(e, "add")}
                        className="hidden"
                      />

                      <button
                        type="button"
                        disabled={processingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className={`w-full inline-flex items-center justify-center gap-1.5 border border-dashed py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.secondaryBtn}`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {processingImage
                          ? "Processing Photos..."
                          : "Upload Multiple Photos"}
                      </button>

                      {previewAddImages.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          {previewAddImages.map((imgSrc, idx) => (
                            <div
                              key={`${idx}-${imgSrc.slice(0, 24)}`}
                              className={`relative group rounded-xl overflow-hidden border aspect-square ${ui.mutedInputBg}`}
                            >
                              <img
                                src={imgSrc}
                                alt={`Preview ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              {idx === 0 && (
                                <span className="absolute bottom-1 left-1 bg-slate-900/85 text-slate-100 text-[9px] font-semibold px-1.5 py-0.5 rounded-md">
                                  Main
                                </span>
                              )}
                              <div className="absolute top-1 right-1 flex items-center gap-1">
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMakePrimaryImage(idx, "add")
                                    }
                                    title="Set as Main Image"
                                    className="bg-slate-900/85 text-slate-100 text-[9px] font-semibold px-1.5 py-0.5 rounded-md cursor-pointer"
                                  >
                                    1st
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveImageAt(idx, "add")
                                  }
                                  title="Remove image"
                                  className="w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <textarea
                      placeholder="Description (optional)"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      rows={3}
                    />

                    <button
                      type="submit"
                      disabled={creatingProduct || processingImage}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm disabled:opacity-50 cursor-pointer ${ui.primaryBtn}`}
                    >
                      <Plus className="w-4 h-4" />
                      {creatingProduct ? "Adding..." : "Add Product"}
                    </button>
                  </form>

                  <div
                    className={`lg:col-span-2 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                        All Products ({filteredProducts.length})
                      </h2>

                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
                        >
                          <Search
                            className={`w-4 h-4 mr-1.5 ${ui.textMuted}`}
                          />
                          <input
                            type="text"
                            placeholder="Search product or color..."
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            className={`bg-transparent text-xs outline-none w-36 sm:w-44 ${ui.textPrimary}`}
                          />
                        </div>

                        <select
                          value={productCatFilter}
                          onChange={(e) => setProductCatFilter(e.target.value)}
                          className={`border rounded-xl px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer ${ui.mutedInputBg}`}
                        >
                          <option value="all">All Categories</option>
                          {STORE_SUBCATEGORIES.map((catLabel) => (
                            <option key={catLabel} value={catLabel}>
                              {catLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {filteredProducts.length === 0 ? (
                      <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                        {products.length === 0
                          ? "ডাটাবেজে এখনো কোনো প্রোডাক্ট নেই। বাম পাশ থেকে যোগ করুন।"
                          : "কোনো ম্যাচিং প্রোডাক্ট পাওয়া যায়নি।"}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {filteredProducts.map((prod) => {
                          const currentStock =
                            typeof prod.stock === "number" ? prod.stock : 10;
                          const isOutOfStock = currentStock <= 0;
                          const isLowStock =
                            currentStock > 0 && currentStock <= 3;
                          const displaySubCat = normalizeSubCategoryLabel(
                            prod.subCategory,
                            prod.category
                          );
                          const allProdImgs = collectProductImages(prod);

                          return (
                            <div
                              key={prod._id}
                              className={`border rounded-2xl p-3.5 flex flex-col justify-between gap-3 ${ui.subCardBg}`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="relative shrink-0">
                                  <img
                                    src={allProdImgs[0] || prod.image}
                                    alt={prod.name}
                                    className={`w-14 h-14 object-cover rounded-xl ${ui.mutedInputBg}`}
                                  />
                                  {allProdImgs.length > 1 && (
                                    <span
                                      className={`absolute -bottom-1 -right-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                        isDay
                                          ? "bg-slate-800 text-slate-100"
                                          : "bg-zinc-200 text-zinc-900"
                                      }`}
                                    >
                                      +{allProdImgs.length - 1}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p
                                    className={`font-semibold text-sm truncate ${ui.textPrimary}`}
                                  >
                                    {prod.name}
                                  </p>
                                  <p className={`text-xs ${ui.textMuted}`}>
                                    {displaySubCat} •{" "}
                                    <span
                                      className={`font-bold ${ui.textPrimary}`}
                                    >
                                      ৳{prod.price}
                                    </span>
                                    {prod.oldPrice ? (
                                      <span className="line-through opacity-60 ml-1">
                                        ৳{prod.oldPrice}
                                      </span>
                                    ) : null}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    <span
                                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                                        isOutOfStock
                                          ? isDay
                                            ? "bg-rose-50 text-rose-700 border-rose-200"
                                            : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                          : isLowStock
                                          ? isDay
                                            ? "bg-amber-50 text-amber-700 border-amber-200"
                                            : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                                          : ui.secondaryBtn
                                      }`}
                                    >
                                      {isOutOfStock
                                        ? "Out of Stock (0)"
                                        : `Stock: ${currentStock}`}
                                    </span>
                                    {prod.sizes && prod.sizes.length > 0 && (
                                      <span
                                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                      >
                                        Sizes: {prod.sizes.join(", ")}
                                      </span>
                                    )}
                                    {prod.colors && prod.colors.length > 0 && (
                                      <span
                                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                      >
                                        Colors: {prod.colors.join(", ")}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div
                                className={`flex items-center justify-between gap-2 pt-2 border-t ${ui.divider}`}
                              >
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={
                                      stockUpdatingId === prod._id ||
                                      currentStock <= 0
                                    }
                                    onClick={() =>
                                      handleQuickStockChange(prod, -1)
                                    }
                                    title="Decrease stock"
                                    className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer ${ui.secondaryBtn}`}
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={stockUpdatingId === prod._id}
                                    onClick={() =>
                                      handleQuickStockChange(prod, 1)
                                    }
                                    title="Increase stock"
                                    className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer ${ui.secondaryBtn}`}
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(prod)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-xl cursor-pointer ${ui.secondaryBtn}`}
                                  >
                                    <Pencil className="w-3 h-3" />
                                    Edit
                                  </button>

                                  {adminRole === "admin" && (
                                    <button
                                      type="button"
                                      disabled={deletingProductId === prod._id}
                                      onClick={() =>
                                        handleDeleteProduct(prod._id)
                                      }
                                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-xl disabled:opacity-50 cursor-pointer ${
                                        isDay
                                          ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                          : "bg-rose-950/60 text-rose-300 border-rose-800/60 hover:bg-rose-900/70"
                                      }`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      {deletingProductId === prod._id
                                        ? "..."
                                        : "Delete"}
                                    </button>
                                  )}
                                </div>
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
                {/* Live Storefront Sync Banner */}
                <div
                  className={`p-4 sm:p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${ui.cardBg}`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <h2
                        className={`text-sm sm:text-base font-bold ${ui.textPrimary}`}
                      >
                        {deliverySettings.storeName || BRAND_NAME} Storefront
                        Live Sync Bridge
                      </h2>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                          isDay
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                        }`}
                      >
                        v{deliverySettings.syncVersion || 1} • LIVE
                      </span>
                    </div>
                    <p className={`text-xs ${ui.textMuted}`}>
                      কুপন তৈরি, ডিসকাউন্ট আপডেট বা স্টোর সেটিংস সেভ করলে MongoDB ও মেইন স্টোরফ্রন্টে তাৎক্ষণিক সিঙ্ক হয়।{" "}
                      {deliverySettings.lastSyncedAt
                        ? `Last synced: ${formatDateTimeBD(
                            deliverySettings.lastSyncedAt
                          )}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={syncingStorefront}
                      onClick={() => void handleManualStorefrontSync()}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                    >
                      <Radio className="w-3.5 h-3.5" />
                      {syncingStorefront ? "Syncing..." : "Push Sync to Store"}
                    </button>
                    <Link
                      href="/"
                      className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border text-xs font-semibold ${ui.secondaryBtn}`}
                    >
                      Preview Store <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Create Coupon Form */}
                  <form
                    onSubmit={handleCreateCoupon}
                    className={`lg:col-span-4 p-5 sm:p-6 rounded-2xl border space-y-3 h-fit ${ui.cardBg}`}
                  >
                    <h3
                      className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                    >
                      <Tag className="w-4 h-4" />
                      Create Promo Coupon
                    </h3>
                    <p className={`text-xs ${ui.textMuted}`}>
                      পার্সেন্টেজ (%) বা ফিক্সড টাকা (৳) ডিসকাউন্ট কুপন তৈরি করে MongoDB-তে সেভ করুন।
                    </p>

                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                      >
                        Coupon Code *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. EID20 or MAV150"
                        value={couponCodeInput}
                        onChange={(e) =>
                          setCouponCodeInput(e.target.value.toUpperCase())
                        }
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm font-mono uppercase outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                        >
                          Discount Type
                        </label>
                        <select
                          value={couponTypeInput}
                          onChange={(e) =>
                            setCouponTypeInput(
                              e.target.value === "fixed" ? "fixed" : "percent"
                            )
                          }
                          className={`w-full border rounded-xl px-3 py-2 text-xs font-semibold outline-none cursor-pointer ${ui.inputBg}`}
                        >
                          <option value="percent">Percentage (%)</option>
                          <option value="fixed">Fixed Amount (৳)</option>
                        </select>
                      </div>

                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                        >
                          {couponTypeInput === "percent"
                            ? "Discount (%)"
                            : "Discount (৳)"}{" "}
                          *
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={couponValueInput}
                          onChange={(e) => setCouponValueInput(e.target.value)}
                          className={`w-full border rounded-xl px-3 py-2 text-sm font-bold outline-none ${ui.inputBg}`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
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
                          className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
                        />
                      </div>

                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                        >
                          Max Discount (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder="Optional"
                          value={couponMaxDiscountInput}
                          onChange={(e) =>
                            setCouponMaxDiscountInput(e.target.value)
                          }
                          className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                        >
                          Usage Limit
                        </label>
                        <input
                          type="number"
                          min={1}
                          placeholder="Unlimited"
                          value={couponUsageLimitInput}
                          onChange={(e) =>
                            setCouponUsageLimitInput(e.target.value)
                          }
                          className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
                        />
                      </div>

                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                        >
                          Expiry Date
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
                        className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                      >
                        Offer Label / Note
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Special Festival Offer"
                        value={couponDescInput}
                        onChange={(e) => setCouponDescInput(e.target.value)}
                        className={`w-full border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingCoupon}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                    >
                      <Plus className="w-4 h-4" />
                      {savingCoupon ? "Saving Coupon..." : "Save & Sync Coupon"}
                    </button>
                  </form>

                  {/* Active & Stored Coupons List */}
                  <div
                    className={`lg:col-span-8 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className={`text-lg font-bold ${ui.textPrimary}`}>
                          Store Coupons ({filteredCoupons.length})
                        </h3>
                        <p className={`text-xs ${ui.textMuted}`}>
                          Active কুপনগুলো চেকআউটে কাস্টমাররা সরাসরি অ্যাপ্লাই করতে পারবেন।
                        </p>
                      </div>

                      <div
                        className={`flex items-center rounded-xl px-3 py-1.5 border ${ui.mutedInputBg}`}
                      >
                        <Search className={`w-4 h-4 mr-1.5 ${ui.textMuted}`} />
                        <input
                          type="text"
                          placeholder="Search coupon code..."
                          value={couponSearch}
                          onChange={(e) => setCouponSearch(e.target.value)}
                          className={`bg-transparent text-xs outline-none w-44 ${ui.textPrimary}`}
                        />
                      </div>
                    </div>

                    {filteredCoupons.length === 0 ? (
                      <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                        কোনো কুপন পাওয়া যায়নি। বাম পাশ থেকে নতুন কুপন তৈরি করুন।
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {filteredCoupons.map((cpn) => (
                          <div
                            key={cpn.id}
                            className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 ${ui.subCardBg}`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(
                                      cpn.code,
                                      cpn.id,
                                      `Coupon "${cpn.code}" কপি হয়েছে`
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold px-2.5 py-1 rounded-xl border cursor-pointer ${ui.secondaryBtn}`}
                                >
                                  <span>{cpn.code}</span>
                                  {copiedId === cpn.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>

                                <span
                                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                    cpn.active
                                      ? isDay
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                      : isDay
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                  }`}
                                >
                                  {cpn.active ? "ACTIVE" : "PAUSED"}
                                </span>
                              </div>

                              <p
                                className={`text-base font-bold ${ui.textPrimary}`}
                              >
                                {cpn.type === "percent"
                                  ? `${cpn.value}% OFF`
                                  : `৳${cpn.value} FLAT OFF`}
                                {cpn.maxDiscount
                                  ? ` (Max ৳${cpn.maxDiscount})`
                                  : ""}
                              </p>

                              <p className={`text-xs ${ui.textMuted}`}>
                                Min Order: ৳
                                {cpn.minOrderAmount.toLocaleString()}
                                {cpn.usageLimit
                                  ? ` • Used: ${cpn.usedCount || 0}/${
                                      cpn.usageLimit
                                    }`
                                  : ` • Used: ${cpn.usedCount || 0}`}
                                {cpn.expiresAt
                                  ? ` • Exp: ${cpn.expiresAt}`
                                  : ""}
                              </p>

                              {cpn.description && (
                                <p className={`text-xs ${ui.textSecondary}`}>
                                  {cpn.description}
                                </p>
                              )}
                            </div>

                            <div
                              className={`pt-2.5 border-t flex items-center justify-between gap-2 ${ui.divider}`}
                            >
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
                                onClick={() => void handleDeleteCoupon(cpn.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                                  isDay
                                    ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                    : "bg-rose-950/60 text-rose-300 border-rose-800/60 hover:bg-rose-900/70"
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                      Customers ({customersList.length})
                    </h2>
                    <p className={`text-xs ${ui.textMuted}`}>
                      প্রতিটি কাস্টমারের মোট অর্ডার এবং খরচের হিসাব দেখুন।
                    </p>
                  </div>
                </div>

                {customersList.length === 0 ? (
                  <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                    কোনো কাস্টমার তথ্য পাওয়া যায়নি।
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {customersList.map((cust) => (
                      <div
                        key={cust.phone}
                        className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 ${ui.subCardBg}`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className={`font-bold text-base truncate ${ui.textPrimary}`}
                            >
                              {cust.name}
                            </h3>
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${ui.secondaryBtn}`}
                            >
                              {cust.orderCount} Orders
                            </span>
                          </div>
                          <p
                            className={`text-xs font-mono ${ui.textSecondary}`}
                          >
                            {cust.phone}
                          </p>
                          <p
                            className={`text-xs line-clamp-2 ${ui.textMuted}`}
                          >
                            {cust.address}
                          </p>
                        </div>

                        <div
                          className={`pt-2.5 border-t flex items-center justify-between ${ui.divider}`}
                        >
                          <div>
                            <p
                              className={`text-[11px] font-medium ${ui.textMuted}`}
                            >
                              Total Spent
                            </p>
                            <p
                              className={`text-sm font-bold ${
                                isDay ? "text-emerald-700" : "text-emerald-400"
                              }`}
                            >
                              ৳{cust.totalSpent.toLocaleString()}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCustomerPhone(cust.phone)
                            }
                            className={`px-3 py-1.5 text-xs rounded-xl cursor-pointer ${ui.primaryBtn}`}
                          >
                            Order History
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* USERS SECTION (WITH USER ACTIVITY VIEW MODAL) */}
            {activeSection === "users" && (
              <div
                className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                      Logged-In &amp; Registered Users (
                      {filteredLoggedInUsers.length})
                    </h2>
                    <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                      যেকোনো ইউজারের নাম বা Email / Name Activity বাটনে ক্লিক করলে ওই ইউজারের লগইন, অর্ডার ও রিভিউ হিস্ট্রি দেখা যাবে।
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void loadLoggedInUsers();
                      showToast("ইউজার তালিকা রিফ্রেশ করা হয়েছে");
                    }}
                    className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh Users
                  </button>
                </div>

                {filteredLoggedInUsers.length === 0 ? (
                  <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                    এখনো কোনো লগইন করা ইউজার পাওয়া যায়নি।
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr
                          className={`border-b ${ui.divider} ${ui.textMuted}`}
                        >
                          <th className="py-2.5 px-3 font-semibold">User</th>
                          <th className="py-2.5 px-3 font-semibold">Email</th>
                          <th className="py-2.5 px-3 font-semibold">
                            Login Method
                          </th>
                          <th className="py-2.5 px-3 font-semibold">
                            District / Address
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-right">
                            Activity &amp; Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${ui.divider}`}>
                        {filteredLoggedInUsers.map((usr) => (
                          <tr key={usr.id} className={ui.hoverRow}>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => setSelectedUserActivity(usr)}
                                className="flex items-center gap-2.5 text-left group cursor-pointer"
                              >
                                <span
                                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                    isDay
                                      ? "bg-slate-800 text-white"
                                      : "bg-zinc-200 text-zinc-900"
                                  }`}
                                >
                                  {usr.name.charAt(0).toUpperCase()}
                                </span>
                                <div>
                                  <p
                                    className={`font-semibold group-hover:underline ${ui.textPrimary}`}
                                  >
                                    {usr.name}
                                  </p>
                                  {usr.lastActiveAt && (
                                    <p
                                      className={`text-[10px] ${ui.textMuted}`}
                                    >
                                      Last active:{" "}
                                      {formatDateTimeBD(usr.lastActiveAt)}
                                    </p>
                                  )}
                                </div>
                              </button>
                            </td>
                            <td
                              className={`py-3 px-3 font-mono text-xs ${ui.textSecondary}`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedUserActivity(usr)}
                                className="hover:underline cursor-pointer"
                              >
                                {usr.email}
                              </button>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border capitalize ${
                                  usr.provider.toLowerCase() === "google"
                                    ? isDay
                                      ? "bg-sky-50 text-sky-700 border-sky-200"
                                      : "bg-sky-950/70 text-sky-300 border-sky-800/60"
                                    : ui.secondaryBtn
                                }`}
                              >
                                <ShieldCheck className="w-3 h-3" />
                                {usr.provider}
                              </span>
                            </td>
                            <td
                              className={`py-3 px-3 text-xs max-w-[220px] truncate ${ui.textMuted}`}
                            >
                              {[usr.district, usr.address]
                                .filter(Boolean)
                                .join(" — ") || "—"}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserActivity(usr)}
                                  className={`inline-flex items-center gap-1 border px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                >
                                  <Activity className="w-3 h-3" />
                                  View Activity
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(
                                      usr.email,
                                      usr.id,
                                      "ইউজার ইমেইল কপি হয়েছে"
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 border px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                >
                                  {copiedId === usr.id ? (
                                    <Check className="w-3 h-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                                {adminRole === "admin" && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLocalUser(usr)}
                                    className={`inline-flex items-center gap-1 border px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                      isDay
                                        ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                        : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                                    }`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SUBSCRIBERS SECTION + DIRECT COMPANY MAIL COMPOSER */}
            {activeSection === "subscribers" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div
                  className={`lg:col-span-7 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2
                        className={`text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                      >
                        <Mail className="w-5 h-5" />
                        Newsletter Subscribers ({filteredSubscribers.length})
                      </h2>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        মেইল পাঠানোর জন্য সাবস্ক্রাইবার সিলেক্ট করুন অথবা সবাইকে একসাথে ক্যাম্পেইন মেইল পাঠান।
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {filteredSubscribers.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                mailRecipients.length ===
                                filteredSubscribers.length
                              ) {
                                setMailRecipients([]);
                              } else {
                                setMailRecipients(
                                  filteredSubscribers.map((s) => s.email)
                                );
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                          >
                            {mailRecipients.length ===
                            filteredSubscribers.length
                              ? "Unselect All"
                              : "Select All"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                filteredSubscribers
                                  .map((s) => s.email)
                                  .join(", "),
                                "all-subs",
                                `${filteredSubscribers.length}টি ইমেইল কপি হয়েছে`
                              )
                            }
                            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Copy All
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {filteredSubscribers.length === 0 ? (
                    <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                      এখনো কোনো সাবস্ক্রাইবার নেই।
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr
                            className={`border-b ${ui.divider} ${ui.textMuted}`}
                          >
                            <th className="py-2.5 px-3 w-10">Pick</th>
                            <th className="py-2.5 px-3 font-semibold">Email</th>
                            <th className="py-2.5 px-3 font-semibold">
                              Joined
                            </th>
                            <th className="py-2.5 px-3 font-semibold text-right">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${ui.divider}`}>
                          {filteredSubscribers.map((sub) => {
                            const isChecked = mailRecipients.includes(
                              sub.email
                            );
                            return (
                              <tr key={sub._id} className={ui.hoverRow}>
                                <td className="py-3 px-3">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() =>
                                      handleToggleMailRecipient(sub.email)
                                    }
                                    className="w-4 h-4 cursor-pointer"
                                  />
                                </td>
                                <td
                                  className={`py-3 px-3 font-medium ${ui.textPrimary}`}
                                >
                                  {sub.email}
                                </td>
                                <td
                                  className={`py-3 px-3 text-xs ${ui.textMuted}`}
                                >
                                  {sub.createdAt
                                    ? parseOrderDate(
                                        sub.createdAt
                                      ).toLocaleDateString("en-GB", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })
                                    : "—"}
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMailRecipients([sub.email])
                                      }
                                      className={`inline-flex items-center gap-1 border px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                                    >
                                      <Mail className="w-3 h-3" />
                                      Compose
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        deletingSubscriberId === sub._id
                                      }
                                      onClick={() =>
                                        handleDeleteSubscriber(sub._id)
                                      }
                                      className={`inline-flex items-center gap-1 border px-2 py-1 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                                        isDay
                                          ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                          : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                                      }`}
                                    >
                                      <Trash2 className="w-3 h-3" />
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

                {/* Company Email Composer */}
                <form
                  onSubmit={handleSendCompanyMailToSubscribers}
                  className={`lg:col-span-5 p-5 sm:p-6 rounded-2xl border space-y-4 h-fit ${ui.cardBg}`}
                >
                  <div>
                    <h3
                      className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                    >
                      <Send className="w-4 h-4" />
                      Send Email via Company Mail
                    </h3>
                    <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                      From:{" "}
                      <strong className={ui.textPrimary}>
                        {deliverySettings.supportEmail || SUPPORT_EMAIL}
                      </strong>
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border p-3 text-xs space-y-1 ${ui.subCardBg}`}
                  >
                    <p className={`font-semibold ${ui.textSecondary}`}>
                      Recipients:{" "}
                      {mailRecipients.length > 0
                        ? `${mailRecipients.length} selected subscriber(s)`
                        : `All ${filteredSubscribers.length} subscriber(s)`}
                    </p>
                    {mailRecipients.length > 0 && (
                      <p
                        className={`font-mono text-[11px] truncate ${ui.textMuted}`}
                      >
                        {mailRecipients.join(", ")}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                    >
                      Email Subject *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. MAVÉRON Exclusive Eid Collection & Flat 20% Off!"
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />
                  </div>

                  <div>
                    <label
                      className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                    >
                      Message Body *
                    </label>
                    <textarea
                      required
                      rows={6}
                      placeholder="Write your promotional offer, coupon code or store announcement..."
                      value={mailBody}
                      onChange={(e) => setMailBody(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none ${ui.inputBg}`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sendingMail || filteredSubscribers.length === 0}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                  >
                    <Send className="w-4 h-4" />
                    {sendingMail
                      ? "Sending Campaign..."
                      : `Send Mail from ${
                          deliverySettings.supportEmail || SUPPORT_EMAIL
                        }`}
                  </button>
                </form>
              </div>
            )}

            {/* REVIEWS SECTION (WITH APPROVE / REJECT / DELETE MODERATION) */}
            {activeSection === "reviews" && (
              <div
                className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2
                      className={`text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                    >
                      <Star className="w-5 h-5 text-amber-400" />
                      Customer Reviews &amp; Moderation (
                      {filteredReviews.length})
                    </h2>
                    <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                      রিভিউ Approve করলে কাস্টমার স্টোরে লাইভ দেখা যাবে; Reject বা Delete করলে হাইড/রিমুভ হবে।
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void loadLocalReviews();
                      showToast("রিভিউ তালিকা রিফ্রেশ করা হয়েছে");
                    }}
                    className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh Reviews
                  </button>
                </div>

                {filteredReviews.length === 0 ? (
                  <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                    এখনো কোনো কাস্টমার রিভিউ জমা পড়েনি।
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredReviews.map((rev) => {
                      const st = rev.status || "pending";
                      return (
                        <div
                          key={rev.id}
                          className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 ${ui.subCardBg}`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <p
                                  className={`font-bold text-sm ${ui.textPrimary}`}
                                >
                                  {rev.name}
                                </p>
                                <span
                                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                    st === "approved"
                                      ? isDay
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                                      : st === "rejected"
                                      ? isDay
                                        ? "bg-rose-50 text-rose-700 border-rose-200"
                                        : "bg-rose-950/70 text-rose-300 border-rose-800/60"
                                      : isDay
                                      ? "bg-amber-50 text-amber-700 border-amber-200"
                                      : "bg-amber-950/70 text-amber-300 border-amber-800/60"
                                  }`}
                                >
                                  {st}
                                </span>
                              </div>
                              <div className="flex items-center gap-0.5 text-amber-400">
                                {Array.from({ length: 5 }).map((_, idx) => (
                                  <Star
                                    key={idx}
                                    className={`w-3.5 h-3.5 ${
                                      idx < rev.rating
                                        ? "fill-amber-400 text-amber-400"
                                        : "opacity-30"
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>

                            <p
                              className={`text-xs sm:text-sm leading-relaxed ${ui.textSecondary}`}
                            >
                              &ldquo;{rev.comment}&rdquo;
                            </p>

                            {rev.photo && (
                              <img
                                src={rev.photo}
                                alt={`${rev.name} review`}
                                className={`w-20 h-20 object-cover rounded-xl border ${ui.mutedInputBg}`}
                              />
                            )}
                          </div>

                          <div
                            className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${ui.divider}`}
                          >
                            <span className={`text-[11px] ${ui.textMuted}`}>
                              {rev.createdAt
                                ? formatDateTimeBD(rev.createdAt)
                                : "Customer Review"}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleModerateReview(rev.id, "approved")
                                }
                                className={`inline-flex items-center gap-1 border px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                  st === "approved"
                                    ? isDay
                                      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                      : "bg-emerald-950 text-emerald-300 border-emerald-700"
                                    : ui.secondaryBtn
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Approve
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleModerateReview(rev.id, "rejected")
                                }
                                className={`inline-flex items-center gap-1 border px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                              >
                                Reject
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleDeleteReview(rev.id)}
                                className={`inline-flex items-center gap-1 border px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                  isDay
                                    ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                    : "bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-800/60"
                                }`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* STAFFS ACTIVITY, PASSWORD & PERMISSIONS SECTION (ADMIN ONLY) */}
            {activeSection === "staffs" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Add Staff Form */}
                  <form
                    onSubmit={handleAddStaffAccount}
                    className={`lg:col-span-4 p-5 sm:p-6 rounded-2xl border space-y-3 h-fit ${ui.cardBg}`}
                  >
                    <h2
                      className={`text-base sm:text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                    >
                      <UserCog className="w-4 h-4" />
                      Add Staff &amp; Set Password
                    </h2>
                    <p className={`text-xs ${ui.textMuted}`}>
                      স্টাফের ইমেইল ও আলাদা লগইন পাসওয়ার্ড সেট করুন। স্টাফ লগইন পেজে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করতে পারবেন।
                    </p>

                    <input
                      type="text"
                      required
                      placeholder="Staff Full Name *"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />
                    <input
                      type="email"
                      required
                      placeholder="Staff Email *"
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Set Staff Login Password (min 6 chars) *"
                      value={newStaffPassword}
                      onChange={(e) => setNewStaffPassword(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />
                    <input
                      type="text"
                      placeholder="Designation (e.g. Order & Courier Executive)"
                      value={newStaffRoleTitle}
                      onChange={(e) => setNewStaffRoleTitle(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />

                    <button
                      type="submit"
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm cursor-pointer ${ui.primaryBtn}`}
                    >
                      <Plus className="w-4 h-4" />
                      Create Staff Account
                    </button>
                  </form>

                  {/* Staff Role Permissions & Password Matrix */}
                  <div
                    className={`lg:col-span-8 p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                  >
                    <div>
                      <h2
                        className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}
                      >
                        Staff Passwords &amp; Access Control Matrix (
                        {staffAccounts.length})
                      </h2>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        প্রত্যেক স্টাফের পাসওয়ার্ড পরিবর্তন করুন এবং কোন কোন সেকশন ব্যবহার করতে পারবে তা অন/অফ করুন।
                      </p>
                    </div>

                    <div className="space-y-4">
                      {staffAccounts.map((st) => (
                        <div
                          key={st.id}
                          className={`border rounded-2xl p-4 space-y-3 ${ui.subCardBg}`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p
                                  className={`font-bold text-sm ${ui.textPrimary}`}
                                >
                                  {st.name}
                                </p>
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
                                {st.hasPassword !== false && (
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${ui.secondaryBtn}`}
                                  >
                                    Password Set ✓
                                  </span>
                                )}
                              </div>
                              <p className={`text-xs ${ui.textMuted}`}>
                                {st.roleTitle} •{" "}
                                <span className="font-mono">{st.email}</span>
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleStaffActive(st.id)}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                            >
                              {st.active ? "Suspend Access" : "Activate Access"}
                            </button>
                          </div>

                          {/* Change Staff Login Password Row */}
                          <div
                            className={`pt-2.5 border-t flex flex-col sm:flex-row items-stretch sm:items-center gap-2 ${ui.divider}`}
                          >
                            <div className="relative flex-1">
                              <KeyRound
                                className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${ui.textMuted}`}
                              />
                              <input
                                type="password"
                                minLength={6}
                                placeholder="New staff password (min 6 chars)..."
                                value={staffPasswordDrafts[st.id] || ""}
                                onChange={(e) =>
                                  setStaffPasswordDrafts((prev) => ({
                                    ...prev,
                                    [st.id]: e.target.value,
                                  }))
                                }
                                className={`w-full border rounded-xl pl-8 pr-3 py-1.5 text-xs outline-none ${ui.inputBg}`}
                              />
                            </div>
                            <button
                              type="button"
                              disabled={
                                updatingStaffPasswordId === st.id ||
                                !(staffPasswordDrafts[st.id] || "").trim()
                              }
                              onClick={() =>
                                void handleChangeStaffPassword(st.id)
                              }
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                            >
                              {updatingStaffPasswordId === st.id
                                ? "Updating..."
                                : "Update Password"}
                            </button>
                          </div>

                          <div
                            className={`pt-2.5 border-t grid grid-cols-2 sm:grid-cols-4 gap-2 ${ui.divider}`}
                          >
                            {STAFF_PERMISSION_LABELS.map((perm) => {
                              const allowed = Boolean(st.permissions[perm.key]);
                              return (
                                <button
                                  key={perm.key}
                                  type="button"
                                  onClick={() =>
                                    handleToggleStaffPermission(st.id, perm.key)
                                  }
                                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-1.5 cursor-pointer ${
                                    allowed
                                      ? isDay
                                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                                        : "bg-emerald-950/70 text-emerald-300 border-emerald-800/70"
                                      : ui.secondaryBtn
                                  }`}
                                >
                                  <span className="truncate">{perm.label}</span>
                                  <span>{allowed ? "ON" : "OFF"}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Staffs Audit Log */}
                <div
                  className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className={`text-base font-bold ${ui.textPrimary}`}>
                        Staffs &amp; Admin Action Audit Log (
                        {staffOnlyLogs.length})
                      </h3>
                      <p className={`text-xs ${ui.textMuted}`}>
                        কোন স্টাফ বা অ্যাডমিন কখন অর্ডার, স্টক, কুরিয়ার বা সেটিংস পরিবর্তন করেছেন তার সম্পূর্ণ রেকর্ড।
                      </p>
                    </div>

                    <select
                      value={staffActivityFilter}
                      onChange={(e) => setStaffActivityFilter(e.target.value)}
                      className={`border rounded-xl px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer ${ui.mutedInputBg}`}
                    >
                      <option value="All">All Staff &amp; Owner</option>
                      <option value="Store Owner">Store Owner</option>
                      {staffAccounts.map((st) => (
                        <option key={st.id} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {staffOnlyLogs.length === 0 ? (
                    <p className={`text-sm py-6 text-center ${ui.textMuted}`}>
                      এখনো কোনো স্টাফ অ্যাক্টিভিটি লগ রেকর্ড হয়নি।
                    </p>
                  ) : (
                    <div className={`divide-y ${ui.divider}`}>
                      {staffOnlyLogs.map((log) => (
                        <div
                          key={log.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-bold px-2 py-0.5 rounded-full border shrink-0 ${ui.secondaryBtn}`}
                            >
                              {log.type}
                            </span>
                            <span
                              className={`font-semibold shrink-0 ${ui.textPrimary}`}
                            >
                              {log.actor}
                            </span>
                            <span className={`truncate ${ui.textSecondary}`}>
                              — {log.detail}
                            </span>
                          </div>
                          <span className={`font-mono shrink-0 ${ui.textMuted}`}>
                            {formatDateTimeBD(log.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* UNIFIED ACTIVITY TIMELINE SECTION */}
            {activeSection === "activity" && (
              <div
                className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${ui.cardBg}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2
                      className={`text-lg font-bold flex items-center gap-2 ${ui.textPrimary}`}
                    >
                      <Activity className="w-5 h-5" />
                      Unified Activity Timeline ({filteredActivityLogs.length})
                    </h2>
                    <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                      সকল ইউজারের Login, Checkout, Order, Review ও Courier অ্যাক্টিভিটির সময়ানুক্রমিক টাইমলাইন।
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "All",
                      "Login",
                      "Checkout",
                      "Order",
                      "Review",
                      "Courier",
                      "Mail",
                      "Audit",
                    ].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setActivityFilter(t)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                          activityFilter === t ? ui.navActive : ui.secondaryBtn
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredActivityLogs.length === 0 ? (
                  <p className={`text-sm py-8 text-center ${ui.textMuted}`}>
                    এই ফিল্টারে কোনো অ্যাক্টিভিটি পাওয়া যায়নি।
                  </p>
                ) : (
                  <div className={`divide-y ${ui.divider}`}>
                    {filteredActivityLogs.map((log) => (
                      <div
                        key={log.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                          <span
                            className={`font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${ui.secondaryBtn}`}
                          >
                            {log.type}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`font-semibold truncate ${ui.textPrimary}`}
                            >
                              {log.actor}
                            </p>
                            <p
                              className={`break-words mt-0.5 ${ui.textSecondary}`}
                            >
                              {log.detail}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono text-[11px] shrink-0 ${ui.textMuted}`}
                        >
                          {formatDateTimeBD(log.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SETTINGS SECTION */}
            {activeSection === "settings" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleSaveDeliverySettings}
                  className={`p-5 sm:p-6 rounded-2xl border space-y-5 ${ui.cardBg}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className={`text-lg font-bold ${ui.textPrimary}`}>
                        Store, Delivery, Wallet &amp; Sync Settings
                      </h2>
                      <p className={`text-xs mt-0.5 ${ui.textMuted}`}>
                        ময়মনসিংহ সিটি ডেলিভারি, স্টোরফ্রন্ট থিম, বিকাশ/নগদ নম্বর এবং কুপন সিঙ্ক নিয়ন্ত্রণ করুন।
                      </p>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold px-3 py-1 rounded-full border self-start ${ui.secondaryBtn}`}
                    >
                      Sync v{deliverySettings.syncVersion || 1}
                    </span>
                  </div>

                  {/* Store Identity & Theme Sync */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Company Support Email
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Storefront Theme Preset
                      </label>
                      <select
                        value={
                          deliverySettings.storefrontThemePreset ||
                          "maveron-obsidian"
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm font-semibold outline-none cursor-pointer ${ui.inputBg}`}
                      >
                        <option value="maveron-obsidian">
                          MAVÉRON Obsidian (Luxury Dark)
                        </option>
                        <option value="maveron-ivory">
                          MAVÉRON Ivory (Warm Editorial)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                    >
                      Storefront Top Announcement Bar (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Free Delivery on Orders Above ৳2,000 • Use Code MAVERON10"
                      value={deliverySettings.heroAnnouncement || ""}
                      onChange={(e) =>
                        setDeliverySettings((prev) => ({
                          ...prev,
                          heroAnnouncement: e.target.value,
                        }))
                      }
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />
                  </div>

                  {/* Delivery & Thresholds */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Inside Mymensingh Delivery (৳)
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Outside Mymensingh Delivery (৳)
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Free Delivery Above (৳)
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>
                  </div>

                  {/* Wallet Numbers */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        bKash Merchant / Personal No.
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm font-mono outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Nagad Account No.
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm font-mono outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
                      >
                        Rocket Account No.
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm font-mono outline-none ${ui.inputBg}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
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
                        className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none cursor-pointer ${ui.inputBg}`}
                      >
                        {COURIER_PARTNERS.map((cp) => (
                          <option key={cp} value={cp}>
                            {cp}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      className={`block text-xs font-semibold mb-1 ${ui.textSecondary}`}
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
                      className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoDeductStock}
                        onChange={(e) => setAutoDeductStock(e.target.checked)}
                        className="w-4 h-4 cursor-pointer"
                      />
                      <span className={ui.textSecondary}>
                        Auto-deduct stock on Confirmed/Shipped/Delivered
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deliverySettings.codEnabled}
                        onChange={(e) =>
                          setDeliverySettings((prev) => ({
                            ...prev,
                            codEnabled: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 cursor-pointer"
                      />
                      <span className={ui.textSecondary}>
                        Cash on Delivery (COD) Active
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deliverySettings.maintenanceMode}
                        onChange={(e) =>
                          setDeliverySettings((prev) => ({
                            ...prev,
                            maintenanceMode: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 cursor-pointer"
                      />
                      <span className={ui.textSecondary}>
                        Store Maintenance Mode
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className={`px-6 py-2.5 rounded-xl text-sm cursor-pointer ${ui.primaryBtn}`}
                  >
                    Save &amp; Sync Store Settings
                  </button>
                </form>
              </div>
            )}
          </main>

          {/* Footer */}
          <footer
            className={`border-t px-4 sm:px-6 py-4 text-xs flex flex-col sm:flex-row items-center justify-between gap-2 ${ui.footerBg}`}
          >
            <p className="font-medium">
              © {new Date().getFullYear()}{" "}
              {deliverySettings.storeName || BRAND_NAME} — {BRAND_TAGLINE}. All
              rights reserved.
            </p>
            <p>
              Support:{" "}
              <a
                href={`mailto:${
                  deliverySettings.supportEmail || SUPPORT_EMAIL
                }`}
                className="underline font-semibold"
              >
                {deliverySettings.supportEmail || SUPPORT_EMAIL}
              </a>
            </p>
          </footer>
        </div>
      </div>

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 ${ui.cardBg}`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${ui.divider}`}
            >
              <div>
                <p
                  className={`text-[11px] font-semibold uppercase tracking-wider ${ui.textMuted}`}
                >
                  Order Details
                </p>
                <h3
                  className={`text-base sm:text-lg font-bold font-mono ${ui.textPrimary}`}
                >
                  #{selectedOrder._id}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className={`p-1.5 rounded-full cursor-pointer ${ui.navIdle}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const pay = extractPaymentInfo(selectedOrder.address);
              return (
                <div
                  className={`border rounded-2xl p-3.5 space-y-1.5 text-xs sm:text-sm ${ui.subCardBg}`}
                >
                  <p>
                    <span className={`font-semibold ${ui.textMuted}`}>
                      Customer:
                    </span>{" "}
                    <span className={`font-bold ${ui.textPrimary}`}>
                      {selectedOrder.customerName}
                    </span>
                  </p>
                  <p>
                    <span className={`font-semibold ${ui.textMuted}`}>
                      Phone:
                    </span>{" "}
                    <span className={`font-mono ${ui.textSecondary}`}>
                      {selectedOrder.phone}
                    </span>
                  </p>
                  <p>
                    <span className={`font-semibold ${ui.textMuted}`}>
                      Payment:
                    </span>{" "}
                    <span className={`font-semibold ${ui.textPrimary}`}>
                      {pay.method}
                      {pay.trxId ? ` (TrxID: ${pay.trxId})` : ""}
                    </span>
                  </p>
                  {selectedOrder.courierTrackingCode && (
                    <p>
                      <span className={`font-semibold ${ui.textMuted}`}>
                        Courier:
                      </span>{" "}
                      <span className={`font-mono ${ui.textPrimary}`}>
                        {selectedOrder.courierName || "Courier"} —{" "}
                        {selectedOrder.courierTrackingCode}
                      </span>
                    </p>
                  )}
                  <p>
                    <span className={`font-semibold ${ui.textMuted}`}>
                      Address:
                    </span>{" "}
                    <span className={ui.textSecondary}>
                      {selectedOrder.address}
                    </span>
                  </p>
                </div>
              );
            })()}

            <div className="space-y-2">
              <p
                className={`text-xs font-bold uppercase tracking-wider ${ui.textMuted}`}
              >
                Ordered Items ({selectedOrder.items?.length || 0})
              </p>
              <div className={`divide-y border rounded-2xl ${ui.divider}`}>
                {selectedOrder.items?.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div>
                      <p className={`font-semibold ${ui.textPrimary}`}>
                        {line.name}
                      </p>
                      <p className={`text-xs ${ui.textMuted}`}>
                        Qty: {line.quantity}
                        {line.size ? ` • Size: ${line.size}` : ""}
                        {line.color ? ` • Color: ${line.color}` : ""}
                      </p>
                    </div>
                    <p className={`font-bold shrink-0 ${ui.textPrimary}`}>
                      ৳{(line.price * line.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t ${ui.divider}`}
            >
              <span className={`text-base font-bold ${ui.textPrimary}`}>
                Total: ৳{Number(selectedOrder.totalAmount).toLocaleString()}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ord = selectedOrder;
                    setSelectedOrder(null);
                    setPackingSlipOrder(ord);
                  }}
                  className={`inline-flex items-center gap-1.5 border px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  Packing Slip
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyOrderSummary(selectedOrder)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs cursor-pointer ${ui.primaryBtn}`}
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Summary
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE PACKING SLIP & INVOICE MODAL */}
      {packingSlipOrder && (
        <div
          onClick={() => setPackingSlipOrder(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            id="packing-slip-print-area"
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-slate-900 border border-slate-300 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start justify-between border-b border-slate-300 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  {BRAND_TAGLINE} • PACKING SLIP &amp; INVOICE
                </p>
                <h2 className="text-2xl font-extrabold tracking-wide text-slate-950 mt-0.5">
                  {deliverySettings.storeName || BRAND_NAME}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {deliverySettings.warehouseAddress} • Hotline:{" "}
                  {deliverySettings.supportPhone}
                </p>
              </div>

              <div className="text-right space-y-1">
                <p className="font-mono text-xs font-bold bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-lg">
                  INV #{packingSlipOrder._id.slice(-8).toUpperCase()}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatDateTimeBD(packingSlipOrder.createdAt)}
                </p>
              </div>
            </div>

            {(() => {
              const pay = extractPaymentInfo(packingSlipOrder.address);
              const codCollectable = packingSlipOrder.paymentVerified
                ? 0
                : pay.codDue !== null
                ? pay.codDue
                : Number(packingSlipOrder.totalAmount) || 0;

              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Deliver To
                      </p>
                      <p className="text-sm font-bold text-slate-950">
                        {packingSlipOrder.customerName}
                      </p>
                      <p className="font-mono font-semibold text-slate-800">
                        Phone: {packingSlipOrder.phone}
                      </p>
                      <p className="text-slate-700 leading-relaxed">
                        {pay.cleanStreet}
                      </p>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Shipment &amp; Payment
                      </p>
                      <p className="font-semibold text-slate-900">
                        Courier:{" "}
                        {packingSlipOrder.courierName ||
                          deliverySettings.defaultCourier}
                      </p>
                      {packingSlipOrder.courierTrackingCode && (
                        <p className="font-mono font-bold text-slate-950">
                          Tracking: {packingSlipOrder.courierTrackingCode}
                        </p>
                      )}
                      <p className="text-slate-700">
                        Method: {pay.method}
                        {pay.trxId ? ` (${pay.trxId})` : ""}
                      </p>
                      <p className="text-sm font-extrabold text-slate-950 pt-1">
                        COD Due: ৳{codCollectable.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b-2 border-slate-300 text-slate-600">
                        <th className="py-2 font-bold">#</th>
                        <th className="py-2 font-bold">Item Description</th>
                        <th className="py-2 font-bold text-center">Qty</th>
                        <th className="py-2 font-bold text-right">Price</th>
                        <th className="py-2 font-bold text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {packingSlipOrder.items?.map((item, i) => (
                        <tr key={i}>
                          <td className="py-2.5 font-mono text-slate-500">
                            {i + 1}
                          </td>
                          <td className="py-2.5">
                            <p className="font-bold text-slate-900">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {[
                                item.size ? `Size: ${item.size}` : "",
                                item.color ? `Color: ${item.color}` : "",
                              ]
                                .filter(Boolean)
                                .join(" • ") || "Standard"}
                            </p>
                          </td>
                          <td className="py-2.5 text-center font-bold">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 text-right font-mono">
                            ৳{Number(item.price).toLocaleString()}
                          </td>
                          <td className="py-2.5 text-right font-mono font-bold">
                            ৳
                            {(
                              Number(item.price) * Number(item.quantity)
                            ).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="border-t-2 border-slate-300 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <p className="text-slate-600 max-w-md">
                      {deliverySettings.slipFooterNote}
                    </p>
                    <div className="sm:text-right space-y-0.5">
                      <p className="text-slate-600">
                        Invoice Total:{" "}
                        <strong className="text-slate-950 text-sm">
                          ৳
                          {Number(
                            packingSlipOrder.totalAmount
                          ).toLocaleString()}
                        </strong>
                      </p>
                      <p className="text-slate-700 font-bold">
                        Cash to Collect: ৳{codCollectable.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="no-print pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPackingSlipOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Packing Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER ACTIVITY DETAILS MODAL */}
      {selectedUserActivity && selectedUserActivityDetails && (
        <div
          onClick={() => setSelectedUserActivity(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 ${ui.cardBg}`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${ui.divider}`}
            >
              <div>
                <p
                  className={`text-[11px] font-semibold uppercase tracking-wider ${ui.textMuted}`}
                >
                  User Activity Inspector
                </p>
                <h3
                  className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}
                >
                  {selectedUserActivity.name} ({selectedUserActivity.email})
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUserActivity(null)}
                className={`p-1.5 rounded-full cursor-pointer ${ui.navIdle}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className={`grid grid-cols-2 sm:grid-cols-4 gap-3 border rounded-2xl p-3.5 text-xs ${ui.subCardBg}`}
            >
              <div>
                <p className={ui.textMuted}>Provider</p>
                <p className={`font-bold uppercase mt-0.5 ${ui.textPrimary}`}>
                  {selectedUserActivity.provider}
                </p>
              </div>
              <div>
                <p className={ui.textMuted}>Total Orders</p>
                <p className={`font-bold mt-0.5 ${ui.textPrimary}`}>
                  {selectedUserActivityDetails.matchedOrders.length}
                </p>
              </div>
              <div>
                <p className={ui.textMuted}>Total Spent</p>
                <p className="font-bold text-emerald-400 mt-0.5">
                  ৳{selectedUserActivityDetails.totalSpent.toLocaleString()}
                </p>
              </div>
              <div>
                <p className={ui.textMuted}>Reviews Posted</p>
                <p className={`font-bold mt-0.5 ${ui.textPrimary}`}>
                  {selectedUserActivityDetails.matchedReviews.length}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p
                className={`text-xs font-bold uppercase tracking-wider ${ui.textMuted}`}
              >
                Orders by {selectedUserActivity.name}
              </p>
              {selectedUserActivityDetails.matchedOrders.length === 0 ? (
                <p className={`text-xs py-2 ${ui.textMuted}`}>
                  এই ইউজারের নামে এখনো কোনো অর্ডার পাওয়া যায়নি।
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedUserActivityDetails.matchedOrders.map((ord) => (
                    <div
                      key={ord._id}
                      className={`border rounded-xl p-3 flex items-center justify-between text-xs ${ui.subCardBg}`}
                    >
                      <div>
                        <p className={`font-bold ${ui.textPrimary}`}>
                          #{ord._id.slice(-6)} — {ord.status || "Pending"}
                        </p>
                        <p className={ui.textMuted}>
                          {formatDateTimeBD(ord.createdAt)} • {ord.phone}
                        </p>
                      </div>
                      <span className={`font-bold ${ui.textPrimary}`}>
                        ৳{Number(ord.totalAmount).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p
                className={`text-xs font-bold uppercase tracking-wider ${ui.textMuted}`}
              >
                Timeline Events ({selectedUserActivityDetails.matchedTimeline.length})
              </p>
              {selectedUserActivityDetails.matchedTimeline.length === 0 ? (
                <p className={`text-xs py-2 ${ui.textMuted}`}>
                  কোনো টাইমলাইন ইভেন্ট নেই।
                </p>
              ) : (
                <div className={`divide-y border rounded-xl p-3 ${ui.divider}`}>
                  {selectedUserActivityDetails.matchedTimeline.map((ev) => (
                    <div
                      key={ev.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className={ui.textSecondary}>
                        <strong>[{ev.type}]</strong> {ev.detail}
                      </span>
                      <span className={`font-mono shrink-0 ${ui.textMuted}`}>
                        {formatDateTimeBD(ev.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER ORDER HISTORY MODAL */}
      {selectedCustomer && (
        <div
          onClick={() => setSelectedCustomerPhone(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 ${ui.cardBg}`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${ui.divider}`}
            >
              <div>
                <h3
                  className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}
                >
                  {selectedCustomer.name}
                </h3>
                <p className={`text-xs font-mono ${ui.textMuted}`}>
                  {selectedCustomer.phone} • {selectedCustomer.orderCount}{" "}
                  Orders
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerPhone(null)}
                className={`p-1.5 rounded-full cursor-pointer ${ui.navIdle}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {selectedCustomer.orders.map((ord) => (
                <div
                  key={ord._id}
                  className={`border rounded-2xl p-3 text-xs space-y-1 ${ui.subCardBg}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-mono ${ui.textMuted}`}>
                      #{ord._id.slice(-6)}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadgeStyle(
                        ord.status || "Pending",
                        isDay
                      )}`}
                    >
                      {ord.status || "Pending"}
                    </span>
                  </div>
                  <p className={`font-semibold ${ui.textSecondary}`}>
                    {ord.items
                      ?.map((i) => `${i.name} ×${i.quantity}`)
                      .join(", ")}
                  </p>
                  <p className={`font-bold ${ui.textPrimary}`}>
                    ৳{Number(ord.totalAmount).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div
          onClick={() => setEditingProduct(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProductEdit}
            className={`border rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-3.5 ${ui.cardBg}`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${ui.divider}`}
            >
              <h3 className={`text-lg font-bold ${ui.textPrimary}`}>
                Edit Product
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className={`p-1.5 rounded-full cursor-pointer ${ui.navIdle}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label
                className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
              >
                Product Name
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                >
                  Category
                </label>
                <select
                  value={editSubCategory}
                  onChange={(e) => setEditSubCategory(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-sm font-medium outline-none cursor-pointer ${ui.inputBg}`}
                >
                  {STORE_SUBCATEGORIES.map((catLabel) => (
                    <option key={catLabel} value={catLabel}>
                      {catLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                >
                  Stock Quantity
                </label>
                <input
                  type="number"
                  min={0}
                  value={editStock}
                  onChange={(e) => setEditStock(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                >
                  Price (BDT)
                </label>
                <input
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                  required
                />
              </div>
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                >
                  Old Price
                </label>
                <input
                  type="number"
                  value={editOldPrice}
                  onChange={(e) => setEditOldPrice(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                >
                  Badge
                </label>
                <input
                  type="text"
                  value={editBadge}
                  onChange={(e) => setEditBadge(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                />
              </div>
              {editCategory === "fashion" &&
              isGarmentOrFootwearWithSizes(editSubCategory) ? (
                <div>
                  <label
                    className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                  >
                    {isFootwearSubCategory(editSubCategory)
                      ? "Shoe Sizes (40, 41, 42, 43)"
                      : "Sizes (M, L, XL)"}
                  </label>
                  <input
                    type="text"
                    value={editSizesText}
                    onChange={(e) => setEditSizesText(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                  />
                </div>
              ) : editCategory === "gadget" ? (
                <div>
                  <label
                    className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
                  >
                    Specs
                  </label>
                  <input
                    type="text"
                    value={editSpecs}
                    onChange={(e) => setEditSpecs(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
                  />
                </div>
              ) : (
                <div />
              )}
            </div>

            <div
              className={`space-y-1.5 border rounded-xl p-2.5 ${ui.subCardBg}`}
            >
              <label
                className={`flex items-center gap-1.5 text-xs font-semibold ${ui.textSecondary}`}
              >
                <Palette className={`w-3.5 h-3.5 ${ui.textMuted}`} />
                Available Colors
              </label>
              <input
                type="text"
                placeholder="e.g. Black, Silver, Midnight Blue"
                value={editColorsText}
                onChange={(e) => setEditColorsText(e.target.value)}
                className={`w-full border rounded-xl px-3 py-2 text-sm outline-none ${ui.inputBg}`}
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
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full border cursor-pointer ${ui.secondaryBtn}`}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
              >
                Per-Variant Stock (e.g. M:4, L:6, 42:3)
              </label>
              <input
                type="text"
                value={editVariantStockText}
                onChange={(e) => setEditVariantStockText(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2 text-xs outline-none ${ui.inputBg}`}
              />
            </div>

            <div
              className={`border rounded-xl p-2.5 space-y-2 ${ui.subCardBg}`}
            >
              <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                <span className={ui.textSecondary}>Flash Sale Active</span>
                <input
                  type="checkbox"
                  checked={editFlashSaleEnabled}
                  onChange={(e) => setEditFlashSaleEnabled(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                />
              </label>
              {editFlashSaleEnabled && (
                <input
                  type="date"
                  value={editFlashSaleEndsAt}
                  onChange={(e) => setEditFlashSaleEndsAt(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-1.5 text-xs outline-none ${ui.inputBg}`}
                />
              )}
            </div>

            {/* Multiple Image Manager inside Edit Modal */}
            <div className={`space-y-2 border rounded-xl p-3 ${ui.subCardBg}`}>
              <label
                className={`flex items-center gap-1.5 text-xs font-semibold ${ui.textSecondary}`}
              >
                <Images className={`w-3.5 h-3.5 ${ui.textMuted}`} />
                Product Photos ({editImagesList.length})
              </label>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Add another Image URL..."
                  value={editImageUrlInput}
                  onChange={(e) => setEditImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddImageUrl("edit");
                    }
                  }}
                  className={`flex-1 border rounded-xl px-3 py-2 text-xs outline-none ${ui.inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => handleAddImageUrl("edit")}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${ui.secondaryBtn}`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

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
                className={`w-full inline-flex items-center justify-center gap-1.5 border border-dashed py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${ui.secondaryBtn}`}
              >
                <Upload className="w-3.5 h-3.5" />
                {processingImage ? "Processing Photos..." : "Upload More Photos"}
              </button>

              {editImagesList.length > 0 && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {editImagesList.map((imgSrc, idx) => (
                    <div
                      key={`edit-${idx}-${imgSrc.slice(0, 24)}`}
                      className={`relative rounded-xl overflow-hidden border aspect-square ${ui.mutedInputBg}`}
                    >
                      <img
                        src={imgSrc}
                        alt={`Edit preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-slate-900/85 text-slate-100 text-[9px] font-semibold px-1.5 py-0.5 rounded-md">
                          Main
                        </span>
                      )}
                      <div className="absolute top-1 right-1 flex items-center gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMakePrimaryImage(idx, "edit")}
                            title="Set as Main Image"
                            className="bg-slate-900/85 text-slate-100 text-[9px] font-semibold px-1.5 py-0.5 rounded-md cursor-pointer"
                          >
                            1st
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImageAt(idx, "edit")}
                          title="Remove image"
                          className="w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label
                className={`block text-xs font-medium mb-1 ${ui.textMuted}`}
              >
                Description
              </label>
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={3}
                className={`w-full border rounded-xl px-3.5 py-2 text-sm outline-none ${ui.inputBg}`}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${ui.secondaryBtn}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit || editImagesList.length === 0}
                className={`px-5 py-2 rounded-xl text-xs disabled:opacity-50 cursor-pointer ${ui.primaryBtn}`}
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