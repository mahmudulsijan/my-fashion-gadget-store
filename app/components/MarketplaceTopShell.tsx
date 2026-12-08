"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  PhoneCall,
  Truck,
  Sun,
  Moon,
  Download,
  Smartphone,
  Share,
  MoreVertical,
  CheckCircle2,
  Maximize2,
  Minimize2,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface CategoryItem {
  id: string;
  labelEn: string;
  labelBn: string;
  subcategories?: string[];
}

export interface HeroSlideItem {
  id: string;
  badgeEn?: string;
  badgeBn?: string;
  titleEn: string;
  titleBn: string;
  subtitleEn?: string;
  subtitleBn?: string;
  ctaEn: string;
  ctaBn: string;
  image: string;
  targetCategory?: string;
}

export interface SearchSuggestionItem {
  id: string;
  name: string;
  price: number;
  image: string;
  categoryLabel: string;
}

interface MarketplaceTopShellProps {
  brandName: string;
  supportPhone?: string;
  lang: "en" | "bn";
  onToggleLang: () => void;
  isLight: boolean;
  onToggleTheme: () => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: string;
  onSelectCategory: (catId: string) => void;
  categories: CategoryItem[];
  heroSlides: HeroSlideItem[];
  cartCount?: number;
  wishlistCount?: number;
  isAuthenticated?: boolean;
  customerName?: string;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
  onOpenAccount?: () => void;
  onOpenOrderTracking?: () => void;
  searchSuggestions?: SearchSuggestionItem[];
  onSearchSubmit?: () => void;
  onSelectSuggestion?: (productId: string) => void;
  onShopNowClick?: (targetCategory?: string) => void;
}

function readFallbackCartCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const keys = ["maveron_cart", "cart", "cartItems", "shopping-cart"];
    for (const key of keys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.items)
          ? parsed.items
          : [];
      if (list.length > 0) {
        return list.reduce(
          (acc: number, item: { quantity?: number; qty?: number }) => {
            const q = Number(item?.quantity ?? item?.qty ?? 1);
            return acc + (Number.isFinite(q) && q > 0 ? q : 1);
          },
          0
        );
      }
    }
  } catch {
    // Ignore storage parse errors
  }
  return 0;
}

export default function MarketplaceTopShell({
  brandName,
  supportPhone = "01533919648",
  lang,
  onToggleLang,
  isLight,
  onToggleTheme,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  categories,
  heroSlides,
  cartCount = 0,
  wishlistCount = 0,
  isAuthenticated = false,
  customerName = "",
  onOpenCart,
  onOpenWishlist,
  onOpenAccount = () => {},
  onOpenOrderTracking,
  searchSuggestions = [],
  onSearchSubmit,
  onSelectSuggestion,
  onShopNowClick,
}: MarketplaceTopShellProps) {
  const [mounted, setMounted] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [mobileSearchExpanded, setMobileSearchExpanded] = useState(false);
  const [fallbackCartCount, setFallbackCartCount] = useState(0);

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [isInstalledApp, setIsInstalledApp] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const topCartBtnRef = useRef<HTMLButtonElement | null>(null);

  const currentSlide = heroSlides[activeSlide] || heroSlides[0];
  const propCartCount = Number.isFinite(Number(cartCount))
    ? Math.max(0, Number(cartCount))
    : 0;
  const effectiveCartCount =
    propCartCount > 0 ? propCartCount : fallbackCartCount;
  const safeWishlistCount = Number.isFinite(Number(wishlistCount))
    ? Math.max(0, Number(wishlistCount))
    : 0;

  useEffect(() => {
    setMounted(true);
    setFallbackCartCount(readFallbackCartCount());

    if (typeof window === "undefined") return;

    const syncCart = () => setFallbackCartCount(readFallbackCartCount());
    window.addEventListener("storage", syncCart);
    window.addEventListener("maveron:cart-updated", syncCart);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone
      );
    setIsInstalledApp(standalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalledApp(true);
      setDeferredPrompt(null);
      setInstallModalOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("storage", syncCart);
      window.removeEventListener("maveron:cart-updated", syncCart);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const triggerFullSearch = () => {
    setSearchDropdownOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  const handleToggleMobileSearch = () => {
    setMobileSearchExpanded((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
      return next;
    });
  };

  const handleShopNow = (targetCategory?: string) => {
    if (onShopNowClick) {
      onShopNowClick(targetCategory);
      return;
    }

    if (targetCategory && targetCategory !== "all") {
      onSelectCategory(targetCategory);
    }

    const catalogEl = document.getElementById("catalog-section");
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleInstallAppClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setDeferredPrompt(null);
        }
        return;
      } catch {
        // Fallback to modal guide if prompt is unavailable
      }
    }
    setInstallModalOpen(true);
  };

  const handleCartClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (onOpenCart) {
      try {
        onOpenCart();
      } catch {
        // Fallback below
      }
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("maveron:open-cart"));

      // বটম নেভিগেশন বারের Cart বাটন খুঁজে পেলে (নিজের বাটন বাদে) সেটায় ক্লিক ফায়ার করবে
      const buttons = Array.from(document.querySelectorAll("button, a"));
      const bottomCartTrigger = buttons.find((el) => {
        if (el === topCartBtnRef.current) return false;
        const rect = el.getBoundingClientRect();
        const isBottomArea = rect.top > window.innerHeight * 0.65;
        const label = (
          el.getAttribute("aria-label") ||
          el.textContent ||
          ""
        ).toLowerCase();
        return isBottomArea && (label.includes("cart") || label.includes("কার্ট"));
      }) as HTMLElement | undefined;

      if (bottomCartTrigger) {
        bottomCartTrigger.click();
      }
    }
  };

  const nextSlide = () => {
    if (!heroSlides.length) return;
    setActiveSlide((prev) => (prev + 1) % heroSlides.length);
  };

  const prevSlide = () => {
    if (!heroSlides.length) return;
    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const dialHref = `tel:${supportPhone.replace(/[^+\d]/g, "")}`;

  const singleBtnClass = isLight
    ? "border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-900"
    : "border-zinc-800 bg-[#0E0E12] hover:bg-zinc-900 text-zinc-100";

  return (
    <div className="w-full max-w-full overflow-x-clip">
      {/* 1. Top Utility Bar */}
      <div
        className={`w-full border-b text-[11px] sm:text-xs ${
          isLight
            ? "bg-zinc-900 text-zinc-200 border-zinc-800"
            : "bg-zinc-950 text-zinc-300 border-zinc-800"
        }`}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-8 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            <a
              href={dialHref}
              aria-label="Call Support"
              title={supportPhone}
              className="inline-flex items-center justify-center p-1 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white transition shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
            </a>
            <span className="text-zinc-600 shrink-0">|</span>
            <span className="inline text-[11px] sm:text-xs text-zinc-200 truncate">
              {lang === "bn"
                ? "সারা বাংলাদেশে দ্রুত হোম ডেলিভারি"
                : "Fast Nationwide Delivery Across Bangladesh"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onOpenOrderTracking && (
              <button
                type="button"
                onClick={onOpenOrderTracking}
                className="inline-flex items-center gap-1 hover:text-white transition cursor-pointer whitespace-nowrap"
              >
                <Truck className="w-3 h-3 shrink-0" />
                <span>{lang === "bn" ? "অর্ডার ট্র্যাক" : "Track Order"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Sticky Main Search Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md w-full overflow-visible ${
          isLight
            ? "bg-white/95 border-zinc-200 text-zinc-900"
            : "bg-[#0E0E12]/95 border-zinc-800 text-zinc-100"
        }`}
      >
        <div className="max-w-7xl mx-auto px-2 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
          {/* Left: Mobile Drawer Trigger + Plain Brand Text */}
          <div
            className={`flex items-center gap-1.5 sm:gap-2 shrink-0 ${
              mobileSearchExpanded ? "hidden sm:flex" : "flex"
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open categories"
              className={`lg:hidden h-8 w-8 rounded-lg border inline-flex items-center justify-center transition cursor-pointer ${singleBtnClass}`}
            >
              <Menu className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onSelectCategory("all")}
              className="text-left cursor-pointer min-w-0 py-1"
            >
              <span className="text-xs sm:text-xl font-black tracking-tight uppercase block truncate max-w-[78px] sm:max-w-none">
                {brandName}
              </span>
            </button>
          </div>

          {/* Center: Search Bar + Mobile Expand/Shrink Toggle */}
          <div
            className={`flex items-center gap-1 min-w-0 ${
              mobileSearchExpanded
                ? "flex-1 max-w-full"
                : "w-auto sm:flex-1 sm:max-w-2xl"
            }`}
          >
            <div ref={searchContainerRef} className="relative flex-1 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  triggerFullSearch();
                }}
                className={`flex items-center h-8 sm:h-10 rounded-lg border overflow-hidden transition min-w-0 ${
                  isLight
                    ? "bg-zinc-50 border-zinc-300 focus-within:border-zinc-900"
                    : "bg-zinc-900 border-zinc-700 focus-within:border-zinc-400"
                }`}
              >
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim().length > 0) {
                      setSearchDropdownOpen(true);
                    }
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    onSearchChange(val);
                    setSearchDropdownOpen(val.trim().length > 0);
                  }}
                  placeholder={lang === "bn" ? "খুঁজুন..." : "Search..."}
                  className={`min-w-0 bg-transparent h-full text-xs sm:text-sm outline-none ${
                    mobileSearchExpanded
                      ? "w-24 xs:w-32 sm:w-full px-2 sm:px-3.5"
                      : "w-0 sm:w-full px-0 sm:px-3.5"
                  }`}
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange("");
                      setSearchDropdownOpen(false);
                    }}
                    aria-label="Clear search"
                    className="px-1 text-zinc-400 hover:text-zinc-600 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}

                <button
                  type={mobileSearchExpanded ? "submit" : "button"}
                  onClick={() => {
                    if (
                      typeof window !== "undefined" &&
                      window.innerWidth < 640 &&
                      !mobileSearchExpanded
                    ) {
                      handleToggleMobileSearch();
                    } else if (
                      typeof window !== "undefined" &&
                      window.innerWidth >= 640
                    ) {
                      triggerFullSearch();
                    }
                  }}
                  aria-label="Search"
                  className={`h-full px-2 sm:px-3.5 font-semibold text-xs flex items-center justify-center gap-1 transition cursor-pointer shrink-0 ${
                    isLight
                      ? "bg-zinc-900 text-white hover:bg-zinc-800"
                      : "bg-zinc-100 text-zinc-900 hover:bg-white"
                  }`}
                >
                  <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden md:inline">
                    {lang === "bn" ? "খুঁজুন" : "Search"}
                  </span>
                </button>
              </form>

              {/* Live Search Suggestions Dropdown */}
              {searchDropdownOpen && searchQuery.trim().length > 0 && (
                <div
                  className={`fixed sm:absolute left-2.5 right-2.5 sm:left-0 sm:right-0 mt-1.5 rounded-xl border shadow-2xl z-50 overflow-hidden ${
                    isLight
                      ? "bg-white border-zinc-200 text-zinc-900"
                      : "bg-[#121216] border-zinc-800 text-zinc-100"
                  }`}
                >
                  <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between opacity-75">
                    <span>
                      {lang === "bn" ? "ম্যাচিং পণ্য" : "Matching Products"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchDropdownOpen(false)}
                      className="text-[11px] font-semibold underline cursor-pointer"
                    >
                      {lang === "bn" ? "বন্ধ করুন" : "Close"}
                    </button>
                  </div>

                  {searchSuggestions.length > 0 ? (
                    <div className="max-h-72 overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-800">
                      {searchSuggestions.slice(0, 6).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSearchDropdownOpen(false);
                            if (onSelectSuggestion) {
                              onSelectSuggestion(item.id);
                            }
                          }}
                          className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                            isLight ? "hover:bg-zinc-100" : "hover:bg-zinc-900"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.image}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                              className="w-10 h-10 rounded-lg object-cover shrink-0 border border-zinc-200 dark:border-zinc-800"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] opacity-65 truncate">
                                {item.categoryLabel}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs sm:text-sm font-bold shrink-0">
                            ৳{item.price}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="px-4 py-5 text-center text-xs opacity-70">
                      {lang === "bn"
                        ? "কোনো প্রোডাক্ট মেলেনি।"
                        : "No matching products found."}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={triggerFullSearch}
                    className={`w-full px-3.5 py-2.5 text-xs font-bold border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between transition cursor-pointer ${
                      isLight
                        ? "bg-zinc-50 hover:bg-zinc-100 text-zinc-900"
                        : "bg-zinc-900/70 hover:bg-zinc-900 text-white"
                    }`}
                  >
                    <span className="truncate">
                      {lang === "bn"
                        ? `"${searchQuery.trim()}"-এর সব ফলাফল দেখুন`
                        : `See all results for "${searchQuery.trim()}"`}
                    </span>
                    <span className="shrink-0 ml-2">→</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Search Expand / Shrink Toggle */}
            <button
              type="button"
              onClick={handleToggleMobileSearch}
              aria-label="Resize search bar"
              title={
                mobileSearchExpanded
                  ? lang === "bn"
                    ? "সার্চ ছোট করুন"
                    : "Shrink search"
                  : lang === "bn"
                    ? "সার্চ বড় করুন"
                    : "Expand search"
              }
              className={`sm:hidden h-8 w-7 rounded-lg border inline-flex items-center justify-center transition cursor-pointer shrink-0 ${singleBtnClass}`}
            >
              {mobileSearchExpanded ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Maximize2 className="w-3 h-3" />
              )}
            </button>
          </div>

          {/* Right: Separate Action Buttons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label="Toggle language"
              className={`h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border text-[10px] sm:text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${singleBtnClass}`}
            >
              {lang === "bn" ? "EN" : "বাং"}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle day or night theme"
              title={
                isLight
                  ? lang === "bn"
                    ? "নাইট মোড"
                    : "Night Mode"
                  : lang === "bn"
                    ? "ডে মোড"
                    : "Day Mode"
              }
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg border inline-flex items-center justify-center transition cursor-pointer shrink-0 ${singleBtnClass}`}
            >
              {isLight ? (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </button>

            {onOpenWishlist && (
              <button
                type="button"
                onClick={onOpenWishlist}
                aria-label="Wishlist"
                className={`relative h-8 w-8 sm:h-9 sm:w-9 rounded-lg border inline-flex items-center justify-center transition cursor-pointer shrink-0 ${singleBtnClass}`}
              >
                <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {mounted && safeWishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 z-10 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {safeWishlistCount}
                  </span>
                )}
              </button>
            )}

            <button
              ref={topCartBtnRef}
              type="button"
              onClick={handleCartClick}
              aria-label="Shopping Cart"
              className={`relative h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-lg border inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 ${singleBtnClass}`}
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="hidden md:inline text-xs font-semibold">
                {lang === "bn" ? "কার্ট" : "Cart"}
              </span>
              {effectiveCartCount > 0 && (
                <span
                  data-testid="top-cart-badge"
                  className={`absolute -top-1.5 -right-1.5 z-20 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-bold leading-none flex items-center justify-center ring-2 ${
                    isLight
                      ? "bg-zinc-900 text-white ring-white"
                      : "bg-zinc-100 text-zinc-900 ring-[#0E0E12]"
                  }`}
                >
                  {effectiveCartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Account"
              className={`h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-lg border inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 ${singleBtnClass}`}
            >
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="hidden md:inline text-xs font-semibold max-w-[90px] truncate">
                {mounted && isAuthenticated
                  ? customerName || (lang === "bn" ? "অ্যাকাউন্ট" : "Account")
                  : lang === "bn"
                    ? "লগইন"
                    : "Sign In"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* 3. Minimal Hero Banner */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4">
        {currentSlide && (
          <div
            className={`relative rounded-xl border overflow-hidden min-h-[240px] sm:min-h-[320px] lg:min-h-[370px] flex items-end ${
              isLight
                ? "bg-zinc-900 border-zinc-200 text-white"
                : "bg-zinc-900 border-zinc-800 text-white"
            }`}
          >
            <img
              src={currentSlide.image}
              alt={lang === "bn" ? currentSlide.titleBn : currentSlide.titleEn}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-32 sm:h-36 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />

            <div className="relative z-10 p-4 sm:p-7 lg:p-8 pb-6 sm:pb-8 max-w-xl space-y-2.5 min-w-0">
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold tracking-tight leading-snug break-words">
                {lang === "bn" ? currentSlide.titleBn : currentSlide.titleEn}
              </h1>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleShopNow(currentSlide.targetCategory)}
                  className="h-8 px-3.5 rounded-lg bg-white text-zinc-900 hover:bg-zinc-100 text-xs font-semibold leading-none inline-flex items-center justify-center transition cursor-pointer"
                >
                  {lang === "bn" ? currentSlide.ctaBn : currentSlide.ctaEn}
                </button>

                {mounted && !isInstalledApp && (
                  <button
                    type="button"
                    onClick={handleInstallAppClick}
                    className="h-8 px-3.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 text-white border border-white/25 text-xs font-semibold leading-none inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === "bn" ? "অ্যাপ ইনস্টল" : "Install App"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Slider Arrows & Dots */}
            {heroSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-lg bg-black/50 hover:bg-black/75 text-white border border-white/15 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-lg bg-black/50 hover:bg-black/75 text-white border border-white/15 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="absolute bottom-3 left-4 sm:left-8 z-10 flex items-center gap-1.5">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeSlide ? "w-6 bg-white" : "w-2 bg-white/40"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Install App Guide Modal */}
      {mounted && installModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => setInstallModalOpen(false)}
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-5 sm:p-6 shadow-2xl space-y-4 my-auto ${
              isLight
                ? "bg-white text-zinc-900 border-zinc-200"
                : "bg-[#121216] text-zinc-100 border-zinc-800"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/images/maveron-logo.png"
                  alt={brandName}
                  loading="lazy"
                  decoding="async"
                  className="w-10 h-10 rounded-xl object-contain shrink-0 border border-zinc-200 dark:border-zinc-800 p-1"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold truncate">
                    {lang === "bn"
                      ? `${brandName} অ্যাপ ইনস্টল করুন`
                      : `Install ${brandName} App`}
                  </h3>
                  <p className="text-xs opacity-70 mt-0.5">
                    {lang === "bn"
                      ? "দ্রুত শপিং ও অফার আপডেটের জন্য হোম স্ক্রিনে রাখুন।"
                      : "Add to your home screen for quick, full-screen access."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                aria-label="Close install modal"
                className={`p-1.5 rounded-lg shrink-0 cursor-pointer ${
                  isLight
                    ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-800"
                    : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  isLight
                    ? "bg-zinc-50 border-zinc-200"
                    : "bg-zinc-900/70 border-zinc-800"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <p className="text-xs sm:text-sm font-bold">
                    {lang === "bn"
                      ? "Android (Chrome / Edge)"
                      : "Android (Chrome / Edge)"}
                  </p>
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-xs opacity-85">
                  <li>
                    {lang === "bn" ? (
                      <>
                        ব্রাউজারের ওপরে ডানদিকে মেনু (
                        <MoreVertical className="w-3.5 h-3.5 inline" />
                        ) ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap the browser menu (
                        <MoreVertical className="w-3.5 h-3.5 inline" />
                        ) at the top right.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === "bn" ? (
                      <>
                        <strong>Install app</strong> বা{" "}
                        <strong>Add to Home screen</strong> সিলেক্ট করুন।
                      </>
                    ) : (
                      <>
                        Select <strong>Install app</strong> or{" "}
                        <strong>Add to Home screen</strong>.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === "bn" ? (
                      <>
                        <strong>Install</strong> চাপলেই হোম স্ক্রিনে{" "}
                        <strong>{brandName}</strong> আইকন যুক্ত হবে।
                      </>
                    ) : (
                      <>
                        Tap <strong>Install</strong> to add{" "}
                        <strong>{brandName}</strong> to your home screen.
                      </>
                    )}
                  </li>
                </ol>
              </div>

              <div
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  isLight
                    ? "bg-zinc-50 border-zinc-200"
                    : "bg-zinc-900/70 border-zinc-800"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Share className="w-4 h-4 shrink-0" />
                  <p className="text-xs sm:text-sm font-bold">
                    {lang === "bn"
                      ? "iPhone / iPad (Safari)"
                      : "iPhone / iPad (Safari)"}
                  </p>
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-xs opacity-85">
                  <li>
                    {lang === "bn" ? (
                      <>
                        Safari-এর <strong>Share</strong> বাটনে ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap the <strong>Share</strong> button in Safari.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === "bn" ? (
                      <>
                        <strong>Add to Home Screen</strong> নির্বাচন করে{" "}
                        <strong>Add</strong> চাপুন।
                      </>
                    ) : (
                      <>
                        Choose <strong>Add to Home Screen</strong> and tap{" "}
                        <strong>Add</strong>.
                      </>
                    )}
                  </li>
                </ol>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] opacity-75">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                {lang === "bn" ? "সহজ ও দ্রুত অ্যাক্সেস" : "Fast & lightweight"}
              </span>

              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  isLight
                    ? "bg-zinc-900 text-white hover:bg-zinc-800"
                    : "bg-white text-zinc-950 hover:bg-zinc-200"
                }`}
              >
                {lang === "bn" ? "ঠিক আছে" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Category Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/70 backdrop-blur-xs">
          <div
            className={`w-72 max-w-[80vw] h-full p-4 flex flex-col justify-between overflow-y-auto border-r ${
              isLight
                ? "bg-white text-zinc-900 border-zinc-200"
                : "bg-[#0E0E12] text-zinc-100 border-zinc-800"
            }`}
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <span className="font-bold text-sm uppercase tracking-wide">
                  {lang === "bn" ? "ক্যাটাগরি" : "Categories"}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 space-y-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-lg text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                      selectedCategory === cat.id
                        ? isLight
                          ? "bg-zinc-900 text-white"
                          : "bg-zinc-100 text-zinc-900"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <span>{lang === "bn" ? cat.labelBn : cat.labelEn}</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}