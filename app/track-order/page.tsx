"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  PackageSearch,
  Search,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  XCircle,
  Globe,
  MessageCircle,
  Mail,
  X,
  Sun,
  Moon,
  Phone,
  Hash,
  Truck,
  ExternalLink,
  History,
  RotateCcw,
  Radio,
} from "lucide-react";

interface TrackedOrderItem {
  name: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
}

interface TrackedOrder {
  _id: string;
  orderId?: string;
  customerName: string;
  maskedPhone: string;
  maskedAddress: string;
  items: TrackedOrderItem[];
  totalAmount: number;
  subtotalAmount?: number;
  deliveryCharge?: number;
  advancePaidAmount?: number;
  codDueAmount?: number;
  courierName?: string;
  courierTrackingId?: string;
  courierTrackingCode?: string;
  courierTrackingUrl?: string;
  liveCourierStatus?: string | null;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

interface RecentLookupItem {
  orderId: string;
  phone: string;
  trackedAt: string;
}

const BRAND_NAME = "MAVÉRON";
const BRAND_TAGLINE = "ELEVATE YOUR EVERYDAY";
const WHATSAPP_WA_LINK = "https://wa.me/8801533919648";
const SUPPORT_EMAIL = "maveron.store@gmail.com";
const RECENT_LOOKUPS_KEY = "maveron_recent_order_lookups";

const PROGRESS_STEPS = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
] as const;

type Lang = "en" | "bn";
type ThemeMode = "night" | "light";
type StatusFilter = "all" | "Pending" | "Confirmed" | "Shipped" | "Delivered";

function formatOrderDate(rawDate?: string): string | null {
  if (!rawDate) return null;
  const dt = new Date(rawDate);
  if (Number.isNaN(dt.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  }).format(dt);
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length >= 13) {
    return "0" + digits.slice(3, 13);
  }
  return digits;
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

function getInitialThemeMode(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const savedTheme = localStorage.getItem("maveron_theme_mode");
    if (savedTheme === "night" || savedTheme === "light") {
      return savedTheme;
    }
  } catch {
    // ignore
  }
  return "light";
}

function getTrackingCode(order: TrackedOrder): string {
  return (order.courierTrackingId || order.courierTrackingCode || "").trim();
}

function resolveCourierTrackUrl(order: TrackedOrder): string | null {
  if (order.courierTrackingUrl && order.courierTrackingUrl.trim()) {
    return order.courierTrackingUrl.trim();
  }
  const code = getTrackingCode(order);
  if (!code) return null;
  const courier = (order.courierName || "").toLowerCase();
  if (courier.includes("pathao")) {
    return `https://merchant.pathao.com/tracking?consignment_id=${encodeURIComponent(
      code
    )}`;
  }
  if (courier.includes("steadfast")) {
    return `https://steadfast.com.bd/t/${encodeURIComponent(code)}`;
  }
  return null;
}

export default function TrackOrderPage() {
  const [lang, setLang] = useState<Lang>("en");
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const [orderIdInput, setOrderIdInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [recentLookups, setRecentLookups] = useState<RecentLookupItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const autoLookupRanRef = useRef(false);

  const isLight = themeMode === "light";

  const t = {
    pageBg: isLight
      ? "bg-[#F4F4F6] text-[#111114]"
      : "bg-[#09090B] text-[#F4F4F5]",
    topBar: isLight
      ? "bg-[#18181B] text-zinc-200 border-b border-zinc-800"
      : "bg-[#121216] text-zinc-300 border-b border-zinc-800",
    headerBg: isLight
      ? "bg-white/95 backdrop-blur-md border-b border-zinc-200"
      : "bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-800",
    surface: isLight
      ? "bg-white border border-zinc-200 shadow-2xs"
      : "bg-[#121216] border border-zinc-800 shadow-sm",
    surfaceAlt: isLight
      ? "bg-zinc-100 border border-zinc-200"
      : "bg-zinc-900 border border-zinc-800",
    pillBtn: isLight
      ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border border-zinc-300"
      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700",
    input: isLight
      ? "bg-zinc-100 border border-zinc-300 text-[#111114] placeholder:text-zinc-500 focus:border-zinc-500"
      : "bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-500 focus:border-zinc-400",
    titleText: isLight ? "text-[#111114]" : "text-white",
    bodyText: isLight ? "text-zinc-700" : "text-zinc-300",
    mutedText: isLight ? "text-zinc-500" : "text-zinc-400",
    cta: isLight
      ? "bg-gradient-to-b from-[#27272A] via-[#18181B] to-[#09090B] hover:opacity-95 text-white"
      : "bg-gradient-to-b from-zinc-100 via-zinc-200 to-zinc-400 hover:brightness-105 text-zinc-950",
    chipActive: isLight
      ? "bg-[#18181B] text-white"
      : "bg-white text-zinc-950",
    chipIdle: isLight
      ? "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
      : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800",
    footerBg: isLight
      ? "bg-white text-zinc-600 border-t border-zinc-200"
      : "bg-[#0E0E12] text-zinc-400 border-t border-zinc-800",
  };

  const saveRecentLookup = useCallback((cleanOrderId: string, contactValue: string) => {
    setRecentLookups((prev) => {
      const next: RecentLookupItem[] = [
        {
          orderId: cleanOrderId,
          phone: contactValue,
          trackedAt: new Date().toISOString(),
        },
        ...prev.filter(
          (item) =>
            !(
              item.orderId.toLowerCase() === cleanOrderId.toLowerCase() &&
              item.phone.toLowerCase() === contactValue.toLowerCase()
            )
        ),
      ].slice(0, 4);
      try {
        localStorage.setItem(RECENT_LOOKUPS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const performLookup = useCallback(
    async (rawOrderId: string, rawPhoneOrEmail: string, activeLang: Lang = lang) => {
      const cleanOrderId = rawOrderId.trim().replace(/^#/, "");
      const trimmedContact = rawPhoneOrEmail.trim();
      const hasAt = trimmedContact.includes("@");
      const cleanPhone = hasAt ? "" : normalizePhone(trimmedContact);
      const cleanEmail = hasAt ? trimmedContact.toLowerCase() : "";

      if (!cleanOrderId || (!cleanPhone && !cleanEmail)) {
        setErrorMsg(
          activeLang === "bn"
            ? "অর্ডার ট্র্যাক করতে Order ID এবং Phone Number বা Email দিন।"
            : "Please enter both Order ID and Phone Number or Email to track your order."
        );
        setSearched(true);
        setOrders([]);
        return;
      }

      if (hasAt) {
        if (!isValidEmail(cleanEmail)) {
          setErrorMsg(
            activeLang === "bn"
              ? "সঠিক Email অথবা ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX বা name@gmail.com)।"
              : "Please enter a valid email address or 11-digit phone number (e.g. 017XXXXXXXX or name@gmail.com)."
          );
          setSearched(true);
          setOrders([]);
          return;
        }
      } else if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
        setErrorMsg(
          activeLang === "bn"
            ? "সঠিক ১১ সংখ্যার মোবাইল নম্বর বা Email দিন (যেমন: 017XXXXXXXX বা name@gmail.com)।"
            : "Please enter a valid 11-digit phone number or email address (e.g. 017XXXXXXXX or name@gmail.com)."
        );
        setSearched(true);
        setOrders([]);
        return;
      }

      const contactForHistory = hasAt ? cleanEmail : cleanPhone;

      setLoading(true);
      setErrorMsg("");
      setSearched(true);
      setStatusFilter("all");

      try {
        const queryParams = new URLSearchParams({
          orderId: cleanOrderId,
        });
        if (hasAt) {
          queryParams.set("email", cleanEmail);
          queryParams.set("phone", cleanEmail);
        } else {
          queryParams.set("phone", cleanPhone);
        }

        const url = `/api/orders/track?${queryParams.toString()}`;
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json();

        if (!res.ok || !data.success || !Array.isArray(data.orders)) {
          throw new Error(data.message || "Could not verify order.");
        }

        const foundOrders = data.orders as TrackedOrder[];
        setOrders(foundOrders);
        if (foundOrders.length > 0) {
          saveRecentLookup(cleanOrderId, contactForHistory);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to search order status.";
        setErrorMsg(msg);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    },
    [lang, saveRecentLookup]
  );

  useEffect(() => {
    let initialLang: Lang = "en";
    try {
      const savedLang =
        localStorage.getItem("maveron_store_lang") ||
        localStorage.getItem("zavero_store_lang");
      if (savedLang === "en" || savedLang === "bn") {
        initialLang = savedLang;
        setLang(savedLang);
      }

      const savedTheme = localStorage.getItem("maveron_theme_mode");
      if (savedTheme === "night" || savedTheme === "light") {
        setThemeMode(savedTheme);
        document.documentElement.setAttribute("data-maveron-theme", savedTheme);
      } else {
        setThemeMode("light");
        document.documentElement.setAttribute("data-maveron-theme", "light");
      }

      const rawRecent = localStorage.getItem(RECENT_LOOKUPS_KEY);
      if (rawRecent) {
        const parsed = JSON.parse(rawRecent);
        if (Array.isArray(parsed)) {
          setRecentLookups(parsed.slice(0, 4));
        }
      }

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const qOrderId = (params.get("orderId") || "").trim();
        const qPhone = (params.get("phone") || params.get("email") || "").trim();
        if (qOrderId) setOrderIdInput(qOrderId);
        if (qPhone) setPhoneInput(qPhone);
        if (qOrderId && qPhone && !autoLookupRanRef.current) {
          autoLookupRanRef.current = true;
          void performLookup(qOrderId, qPhone, initialLang);
        }
      }
    } catch {
      // ignore
    }
  }, [performLookup]);

  const toggleLanguage = () => {
    const next: Lang = lang === "en" ? "bn" : "en";
    setLang(next);
    try {
      localStorage.setItem("maveron_store_lang", next);
    } catch {
      // ignore
    }
  };

  const toggleThemeMode = () => {
    const next: ThemeMode = themeMode === "night" ? "light" : "night";
    setThemeMode(next);
    try {
      localStorage.setItem("maveron_theme_mode", next);
      document.documentElement.setAttribute("data-maveron-theme", next);
      document.documentElement.style.colorScheme =
        next === "light" ? "light" : "dark";
    } catch {
      // ignore
    }
  };

  const handleCopyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLookup(orderIdInput, phoneInput, lang);
  };

  const handleResetLookup = () => {
    setOrderIdInput("");
    setPhoneInput("");
    setOrders([]);
    setStatusFilter("all");
    setSearched(false);
    setErrorMsg("");
  };

  const visibleOrders = useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter(
      (ord) =>
        (ord.status || "Pending").toLowerCase() === statusFilter.toLowerCase()
    );
  }, [orders, statusFilter]);

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
      case "Shipped":
        return "bg-sky-500/15 text-sky-500 border-sky-500/30";
      case "Confirmed":
        return "bg-indigo-500/15 text-indigo-500 border-indigo-500/30";
      case "Cancelled":
        return "bg-rose-500/15 text-rose-500 border-rose-500/30";
      default:
        return "bg-amber-500/15 text-amber-500 border-amber-500/30";
    }
  };

  const getStatusLabel = (status: string) => {
    if (lang !== "bn") return status;
    switch (status) {
      case "Pending":
        return "পেন্ডিং";
      case "Confirmed":
        return "কনফার্মড";
      case "Shipped":
        return "শিপড";
      case "Delivered":
        return "ডেলিভার্ড";
      case "Cancelled":
        return "বাতিল";
      default:
        return status;
    }
  };

  return (
    <div
      suppressHydrationWarning
      className={`min-h-screen flex flex-col ${t.pageBg}`}
    >
      {/* Top Announcement Bar */}
      <div className={`text-xs py-2 px-4 text-center ${t.topBar}`}>
        {lang === "bn"
          ? `${BRAND_NAME} (${BRAND_TAGLINE}) • নিরাপদ অর্ডার ও কুরিয়ার স্ট্যাটাস ট্র্যাকিং`
          : `${BRAND_NAME} — ${BRAND_TAGLINE} • Verified Order & Courier Status Lookup`}
      </div>

      {/* Header */}
      <header className={`sticky top-0 z-30 ${t.headerBg}`}>
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <Link
            href="/"
            className={`inline-flex items-center gap-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${t.titleText}`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{lang === "bn" ? "স্টোরে ফিরুন" : "Back to Store"}</span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="text-right leading-none mr-1">
              <span
                className={`font-black text-sm sm:text-lg tracking-wider block ${t.titleText}`}
              >
                {BRAND_NAME}
              </span>
              <span
                className={`text-[9px] tracking-[0.18em] font-semibold hidden sm:block ${t.mutedText}`}
              >
                {BRAND_TAGLINE}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label="Toggle Light or Night Mode"
              className={`h-9 px-3 rounded-full flex items-center gap-1.5 text-xs font-bold transition cursor-pointer ${t.pillBtn}`}
            >
              {themeMode === "night" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {themeMode === "night"
                  ? lang === "bn"
                    ? "লাইট"
                    : "Light"
                  : lang === "bn"
                  ? "নাইট"
                  : "Night"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className={`h-9 px-3 rounded-full flex items-center gap-1 text-xs font-bold transition cursor-pointer ${t.pillBtn}`}
            >
              <Globe className={`w-3.5 h-3.5 ${t.mutedText}`} />
              <span>{lang === "en" ? "বাংলা" : "EN"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 py-8 sm:py-10 space-y-6">
        <div className={`rounded-3xl p-5 sm:p-8 space-y-4 ${t.surface}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  isLight
                    ? "bg-[#18181B] text-white"
                    : "bg-gradient-to-br from-zinc-200 to-zinc-400 text-zinc-950"
                }`}
              >
                <PackageSearch className="w-5 h-5" />
              </div>
              <div>
                <h1 className={`text-xl sm:text-2xl font-bold ${t.titleText}`}>
                  {lang === "bn"
                    ? "আপনার অর্ডার ট্র্যাক করুন"
                    : "Track Your Order"}
                </h1>
                <p className={`text-xs sm:text-sm ${t.mutedText}`}>
                  {lang === "bn"
                    ? "অর্ডার দেখতে Order ID এবং অর্ডারের সময় ব্যবহৃত Phone Number বা Email দিন।"
                    : "Enter both your Order ID and Phone Number or Email. Results only appear when both match."}
                </p>
              </div>
            </div>

            {(orderIdInput || phoneInput || searched) && (
              <button
                type="button"
                onClick={handleResetLookup}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer shrink-0 ${t.pillBtn}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {lang === "bn" ? "রিসেট" : "Reset"}
                </span>
              </button>
            )}
          </div>

          <form onSubmit={handleSearch} className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Order ID */}
              <div className="space-y-1.5">
                <label
                  htmlFor="track-order-id"
                  className={`block text-xs font-bold ${t.titleText}`}
                >
                  {lang === "bn" ? "অর্ডার আইডি (Order ID) *" : "Order ID *"}
                </label>
                <div className="relative">
                  <Hash
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${t.mutedText}`}
                  />
                  <input
                    id="track-order-id"
                    type="text"
                    required
                    value={orderIdInput}
                    onChange={(e) => setOrderIdInput(e.target.value)}
                    placeholder={
                      lang === "bn"
                        ? "যেমন: 675f... অথবা MVR-123456"
                        : "e.g. 675f... or MVR-123456"
                    }
                    className={`w-full rounded-xl pl-10 pr-9 py-3 text-sm outline-none ${t.input}`}
                  />
                  {orderIdInput && (
                    <button
                      type="button"
                      onClick={() => setOrderIdInput("")}
                      aria-label="Clear Order ID"
                      className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer ${t.mutedText}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Phone Number or Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="track-phone"
                  className={`block text-xs font-bold ${t.titleText}`}
                >
                  {lang === "bn"
                    ? "মোবাইল নম্বর বা ইমেইল (Phone Number or Email) *"
                    : "Phone Number or Email *"}
                </label>
                <div className="relative">
                  <Phone
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${t.mutedText}`}
                  />
                  <input
                    id="track-phone"
                    type="text"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder={
                      lang === "bn"
                        ? "যেমন: 017XXXXXXXX বা name@gmail.com"
                        : "e.g. 017XXXXXXXX or name@gmail.com"
                    }
                    className={`w-full rounded-xl pl-10 pr-9 py-3 text-sm outline-none ${t.input}`}
                  />
                  {phoneInput && (
                    <button
                      type="button"
                      onClick={() => setPhoneInput("")}
                      aria-label="Clear Phone Number or Email"
                      className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer ${t.mutedText}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={loading}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 disabled:opacity-50 text-sm font-extrabold px-6 py-3 rounded-xl transition cursor-pointer ${t.cta}`}
              >
                <Search className="w-4 h-4" />
                <span>
                  {loading
                    ? lang === "bn"
                      ? "যাচাই ও খোঁজা হচ্ছে..."
                      : "Verifying & Searching..."
                    : lang === "bn"
                    ? "অর্ডার খুঁজুন"
                    : "Track Order"}
                </span>
              </button>

              {recentLookups.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold mr-1 ${t.mutedText}`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>{lang === "bn" ? "সাম্প্রতিক:" : "Recent:"}</span>
                  </span>
                  {recentLookups.map((item) => (
                    <button
                      key={`${item.orderId}-${item.phone}`}
                      type="button"
                      onClick={() => {
                        setOrderIdInput(item.orderId);
                        setPhoneInput(item.phone);
                        void performLookup(item.orderId, item.phone, lang);
                      }}
                      className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg cursor-pointer transition ${t.pillBtn}`}
                    >
                      #{item.orderId}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm rounded-2xl p-4">
            {errorMsg}
          </div>
        )}

        {searched && !loading && !errorMsg && (
          <div className="space-y-4">
            {orders.length > 0 && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3 ${t.surface}`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: "all", en: "All", bn: "সব" },
                      { key: "Pending", en: "Pending", bn: "পেন্ডিং" },
                      { key: "Confirmed", en: "Confirmed", bn: "কনফার্মড" },
                      { key: "Shipped", en: "Shipped", bn: "শিপড" },
                      { key: "Delivered", en: "Delivered", bn: "ডেলিভার্ড" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        statusFilter === tab.key ? t.chipActive : t.chipIdle
                      }`}
                    >
                      {lang === "bn" ? tab.bn : tab.en}
                    </button>
                  ))}
                </div>
                <span className={`text-xs font-semibold px-2 ${t.mutedText}`}>
                  {visibleOrders.length}{" "}
                  {lang === "bn" ? "টি অর্ডার" : "order(s)"}
                </span>
              </div>
            )}

            {visibleOrders.length === 0 ? (
              <div
                className={`rounded-3xl p-8 text-center space-y-2 ${t.surface}`}
              >
                <p className={`text-sm font-semibold ${t.titleText}`}>
                  {lang === "bn"
                    ? "Order ID এবং Phone Number বা Email মিলেনি"
                    : "Order ID and Phone Number or Email did not match"}
                </p>
                <p className={`text-xs ${t.mutedText}`}>
                  {lang === "bn"
                    ? "সঠিক Order ID এবং অর্ডার করার সময় ব্যবহৃত সঠিক মোবাইল নম্বর বা ইমেইল একসাথে দিন।"
                    : "Please make sure both the Order ID and the exact Phone Number or Email used during checkout match an existing order."}
                </p>
              </div>
            ) : (
              visibleOrders.map((order) => {
                const currentStatus = order.status || "Pending";
                const isCancelled = currentStatus === "Cancelled";
                const activeStepIdx = Math.max(
                  0,
                  PROGRESS_STEPS.findIndex(
                    (step) => step.toLowerCase() === currentStatus.toLowerCase()
                  )
                );
                const formattedDate = formatOrderDate(order.createdAt);
                const displayId = order.orderId || order._id;
                const trackingCode = getTrackingCode(order);
                const courierUrl = resolveCourierTrackUrl(order);
                const liveCourierLabel = order.liveCourierStatus?.trim() || "";

                const advancePaid =
                  typeof order.advancePaidAmount === "number"
                    ? order.advancePaidAmount
                    : typeof order.deliveryCharge === "number"
                    ? order.deliveryCharge
                    : 0;
                const codDue =
                  typeof order.codDueAmount === "number"
                    ? order.codDueAmount
                    : Math.max(0, Number(order.totalAmount || 0) - advancePaid);

                const whatsappSupportText = encodeURIComponent(
                  lang === "bn"
                    ? `হ্যালো MAVÉRON, আমার অর্ডার #${displayId} (${getStatusLabel(
                        currentStatus
                      )}) সম্পর্কে জানতে চাচ্ছি।`
                    : `Hello MAVÉRON, I need help with Order #${displayId} (Status: ${currentStatus}).`
                );

                return (
                  <div
                    key={order._id}
                    className={`rounded-3xl p-5 sm:p-6 space-y-5 ${t.surface}`}
                  >
                    <div
                      className={`flex flex-wrap items-start justify-between gap-3 pb-3 border-b ${
                        isLight ? "border-zinc-200" : "border-zinc-800"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-mono ${t.mutedText}`}>
                            {lang === "bn" ? "অর্ডার আইডি:" : "Order ID:"}{" "}
                            {displayId}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyValue(`ord-${order._id}`, displayId)
                            }
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md transition cursor-pointer ${t.pillBtn}`}
                            title="Copy Order ID"
                          >
                            {copiedKey === `ord-${order._id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span>
                                  {lang === "bn" ? "কপি হয়েছে" : "Copied"}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>
                                  {lang === "bn" ? "কপি আইডি" : "Copy ID"}
                                </span>
                              </>
                            )}
                          </button>
                        </div>

                        <h2 className={`text-base font-bold ${t.titleText}`}>
                          {order.customerName} • {order.maskedPhone}
                        </h2>

                        {formattedDate && (
                          <p className={`text-xs ${t.mutedText}`}>
                            {lang === "bn" ? "অর্ডারের সময়:" : "Placed on:"}{" "}
                            {formattedDate}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {liveCourierLabel && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border bg-cyan-500/15 text-cyan-500 border-cyan-500/30">
                            <Radio className="w-3.5 h-3.5 animate-pulse" />
                            <span>
                              {lang === "bn"
                                ? `লাইভ কুরিয়ার: ${liveCourierLabel}`
                                : `Live Courier: ${liveCourierLabel}`}
                            </span>
                          </span>
                        )}

                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${getStatusBadgeStyle(
                            currentStatus
                          )}`}
                        >
                          {currentStatus === "Delivered" ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : isCancelled ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {getStatusLabel(currentStatus)}
                        </span>
                      </div>
                    </div>

                    {/* Progress Stepper */}
                    {isCancelled ? (
                      <div className="bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold px-4 py-2.5 rounded-2xl">
                        {lang === "bn"
                          ? "এই অর্ডারটি বাতিল করা হয়েছে। সহায়তার জন্য সাপোর্টে যোগাযোগ করুন।"
                          : "This order has been cancelled. For assistance, contact support."}
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {PROGRESS_STEPS.map((step, idx) => {
                          const completed = idx <= activeStepIdx;
                          return (
                            <div key={step} className="space-y-1.5">
                              <div
                                className={`h-2 rounded-full transition ${
                                  completed
                                    ? isLight
                                      ? "bg-[#18181B]"
                                      : "bg-white"
                                    : isLight
                                    ? "bg-zinc-200"
                                    : "bg-zinc-800"
                                }`}
                              />
                              <p
                                className={`text-[11px] font-bold text-center ${
                                  completed ? t.titleText : t.mutedText
                                }`}
                              >
                                {getStatusLabel(step)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Courier Tracking Card (when available) */}
                    {(order.courierName || trackingCode || liveCourierLabel) && (
                      <div
                        className={`rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${t.surfaceAlt}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <Truck
                            className={`w-4 h-4 mt-0.5 shrink-0 ${t.titleText}`}
                          />
                          <div className="text-xs space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className={`font-bold ${t.titleText}`}>
                                {lang === "bn"
                                  ? "কুরিয়ার তথ্য"
                                  : "Courier Dispatch"}
                                {order.courierName
                                  ? ` • ${order.courierName}`
                                  : ""}
                              </p>
                              {liveCourierLabel && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full border bg-cyan-500/15 text-cyan-500 border-cyan-500/30">
                                  <Radio className="w-2.5 h-2.5" />
                                  <span>{liveCourierLabel}</span>
                                </span>
                              )}
                            </div>

                            {trackingCode && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`font-mono ${t.bodyText}`}>
                                  {lang === "bn"
                                    ? "ট্র্যাকিং/কনসাইনমেন্ট আইডি:"
                                    : "Tracking ID:"}{" "}
                                  {trackingCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyValue(
                                      `trk-${order._id}`,
                                      trackingCode
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${t.pillBtn}`}
                                >
                                  {copiedKey === `trk-${order._id}` ? (
                                    <>
                                      <Check className="w-2.5 h-2.5 text-emerald-500" />
                                      <span>
                                        {lang === "bn" ? "কপিড" : "Copied"}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-2.5 h-2.5" />
                                      <span>
                                        {lang === "bn" ? "কপি" : "Copy"}
                                      </span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {courierUrl && (
                          <a
                            href={courierUrl}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl shrink-0 ${t.cta}`}
                          >
                            <span>
                              {lang === "bn"
                                ? "কুরিয়ারে ট্র্যাক করুন"
                                : "Track on Courier"}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}

                    <div
                      className={`text-xs sm:text-sm space-y-1.5 ${t.bodyText}`}
                    >
                      <p>
                        <span className={`font-semibold ${t.titleText}`}>
                          {lang === "bn" ? "ঠিকানা:" : "Address:"}
                        </span>{" "}
                        {order.maskedAddress}
                      </p>
                      <p>
                        <span className={`font-semibold ${t.titleText}`}>
                          {lang === "bn" ? "আইটেম:" : "Items:"}
                        </span>{" "}
                        {(order.items || [])
                          .map(
                            (item) =>
                              `${item.name}${
                                item.size ? ` (${item.size})` : ""
                              }${item.color ? ` • ${item.color}` : ""} ×${
                                item.quantity
                              }`
                          )
                          .join(", ")}
                      </p>
                    </div>

                    {/* Payment & Total Breakdown */}
                    <div
                      className={`pt-3 border-t space-y-2 ${
                        isLight ? "border-zinc-200" : "border-zinc-800"
                      }`}
                    >
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 text-xs ${t.mutedText}`}
                      >
                        <span>
                          {lang === "bn"
                            ? `অগ্রিম ডেলিভারি চার্জ: ৳${advancePaid.toLocaleString()}`
                            : `Advance Paid: ৳${advancePaid.toLocaleString()}`}
                        </span>
                        <span className="font-semibold text-emerald-500">
                          {lang === "bn"
                            ? `ডেলিভারিতে বাকি (COD): ৳${codDue.toLocaleString()}`
                            : `COD Due: ৳${codDue.toLocaleString()}`}
                        </span>
                      </div>

                      <div
                        className={`flex items-center justify-between text-sm font-bold ${t.titleText}`}
                      >
                        <span>
                          {lang === "bn"
                            ? "সর্বমোট অর্ডার মূল্য"
                            : "Total Order Amount"}
                        </span>
                        <span>
                          ৳{Number(order.totalAmount).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-end">
                      <a
                        href={`${WHATSAPP_WA_LINK}?text=${whatsappSupportText}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl ${t.pillBtn}`}
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                        <span>
                          {lang === "bn"
                            ? "এই অর্ডার নিয়ে সাপোর্টে মেসেজ দিন"
                            : "Ask Support About This Order"}
                        </span>
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className={`px-4 py-4 text-xs ${t.footerBg}`}>
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span>
            {lang === "bn"
              ? "অর্ডার নিয়ে সহায়তা প্রয়োজন?"
              : "Need help with your order?"}
          </span>
          <div className="flex items-center gap-4">
            <a
              href={WHATSAPP_WA_LINK}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-emerald-500 hover:underline font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className={`inline-flex items-center gap-1 ${
                isLight ? "hover:text-zinc-950" : "hover:text-white"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}