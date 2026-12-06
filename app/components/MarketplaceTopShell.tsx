"use client";

import React, { useState } from "react";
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
  Sparkles,
} from "lucide-react";

export interface CategoryItem {
  id: string;
  labelEn: string;
  labelBn: string;
  subcategories?: string[];
}

export interface HeroSlideItem {
  id: string;
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  ctaEn: string;
  ctaBn: string;
  image: string;
  targetCategory?: string;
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
  cartCount: number;
  wishlistCount?: number;
  isAuthenticated: boolean;
  customerName?: string;
  onOpenCart: () => void;
  onOpenWishlist?: () => void;
  onOpenAccount: () => void;
  onOpenOrderTracking?: () => void;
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
  cartCount,
  wishlistCount = 0,
  isAuthenticated,
  customerName,
  onOpenCart,
  onOpenWishlist,
  onOpenAccount,
  onOpenOrderTracking,
}: MarketplaceTopShellProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentSlide = heroSlides[activeSlide] || heroSlides[0];

  const nextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % heroSlides.length);
  };

  const prevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const dialHref = `tel:${supportPhone.replace(/[^+\d]/g, "")}`;

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      {/* 1. Top Utility Bar */}
      <div
        className={`w-full border-b text-[11px] sm:text-xs ${
          isLight
            ? "bg-zinc-900 text-zinc-200 border-zinc-800"
            : "bg-zinc-950 text-zinc-300 border-zinc-800"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-8 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <a
              href={dialHref}
              aria-label="Call Support"
              title="Support"
              className="inline-flex items-center justify-center p-1 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white transition shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
            </a>
            <span className="hidden sm:inline text-zinc-600">|</span>
            <span className="hidden sm:inline text-zinc-300 truncate">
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

            <button
              type="button"
              onClick={onToggleLang}
              className="px-2 py-0.5 rounded border border-zinc-700 hover:border-zinc-500 text-[10px] font-semibold uppercase tracking-wide cursor-pointer shrink-0"
            >
              {lang === "bn" ? "EN" : "বাংলা"}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-1 rounded hover:bg-zinc-800 transition cursor-pointer shrink-0"
            >
              {isLight ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Sticky Main Search Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md w-full ${
          isLight
            ? "bg-white/95 border-zinc-200 text-zinc-900"
            : "bg-[#0E0E12]/95 border-zinc-800 text-zinc-100"
        }`}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
          {/* Left: Mobile Drawer Trigger + Brand Logo */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open categories"
              className={`lg:hidden p-1.5 sm:p-2 rounded-lg border transition cursor-pointer ${
                isLight
                  ? "border-zinc-200 hover:bg-zinc-100"
                  : "border-zinc-800 hover:bg-zinc-900"
              }`}
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onSelectCategory("all")}
              className="text-left cursor-pointer min-w-0"
            >
              <span className="text-sm sm:text-xl font-black tracking-tight uppercase block truncate max-w-[92px] sm:max-w-none">
                {brandName}
              </span>
            </button>
          </div>

          {/* Center: Marketplace Search Bar */}
          <div className="flex-1 min-w-0 max-w-2xl">
            <div
              className={`flex items-center rounded-lg border overflow-hidden transition min-w-0 ${
                isLight
                  ? "bg-zinc-50 border-zinc-300 focus-within:border-zinc-900"
                  : "bg-zinc-900 border-zinc-700 focus-within:border-zinc-400"
              }`}
            >
              <select
                value={selectedCategory}
                onChange={(e) => onSelectCategory(e.target.value)}
                aria-label="Filter category"
                className={`hidden md:block text-xs font-medium px-3 py-2.5 border-r outline-none cursor-pointer shrink-0 ${
                  isLight
                    ? "bg-zinc-100 text-zinc-700 border-zinc-300"
                    : "bg-zinc-800 text-zinc-300 border-zinc-700"
                }`}
              >
                <option value="all">
                  {lang === "bn" ? "সব ক্যাটাগরি" : "All Categories"}
                </option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {lang === "bn" ? cat.labelBn : cat.labelEn}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  lang === "bn" ? "পণ্য খুঁজুন..." : "Search products..."
                }
                className="w-full min-w-0 bg-transparent px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm outline-none"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="px-1.5 sm:px-2 text-zinc-400 hover:text-zinc-600 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                aria-label="Search"
                className={`px-2.5 sm:px-4 py-2 sm:py-2.5 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                  isLight
                    ? "bg-zinc-900 text-white hover:bg-zinc-800"
                    : "bg-zinc-100 text-zinc-900 hover:bg-white"
                }`}
              >
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">
                  {lang === "bn" ? "খুঁজুন" : "Search"}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Wishlist, Cart, Account */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {onOpenWishlist && (
              <button
                type="button"
                onClick={onOpenWishlist}
                aria-label="Wishlist"
                className={`relative p-1.5 sm:p-2 rounded-lg border transition cursor-pointer ${
                  isLight
                    ? "border-zinc-200 hover:bg-zinc-100"
                    : "border-zinc-800 hover:bg-zinc-900"
                }`}
              >
                <Heart className="w-4 h-4" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Shopping Cart"
              className={`relative p-1.5 sm:px-3 sm:py-2 rounded-lg border flex items-center gap-1.5 transition cursor-pointer ${
                isLight
                  ? "border-zinc-200 hover:bg-zinc-100"
                  : "border-zinc-800 hover:bg-zinc-900"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden md:inline text-xs font-semibold">
                {lang === "bn" ? "কার্ট" : "Cart"}
              </span>
              <span
                className={`min-w-[16px] h-[16px] px-1 rounded text-[10px] font-bold flex items-center justify-center ${
                  isLight
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-900"
                }`}
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Account"
              className={`p-1.5 sm:px-3 sm:py-2 rounded-lg border flex items-center gap-1.5 transition cursor-pointer ${
                isLight
                  ? "border-zinc-200 hover:bg-zinc-100"
                  : "border-zinc-800 hover:bg-zinc-900"
              }`}
            >
              <User className="w-4 h-4" />
              <span className="hidden md:inline text-xs font-semibold max-w-[90px] truncate">
                {isAuthenticated
                  ? customerName || (lang === "bn" ? "অ্যাকাউন্ট" : "Account")
                  : lang === "bn"
                  ? "লগইন"
                  : "Sign In"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* 3. Full-Width Main Hero Slider */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4">
        {currentSlide && (
          <div
            className={`relative rounded-xl border overflow-hidden min-h-[240px] sm:min-h-[340px] lg:min-h-[390px] flex items-center ${
              isLight
                ? "bg-zinc-900 border-zinc-200 text-white"
                : "bg-zinc-900 border-zinc-800 text-white"
            }`}
          >
            <img
              src={currentSlide.image}
              alt={lang === "bn" ? currentSlide.titleBn : currentSlide.titleEn}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent" />

            <div className="relative z-10 p-4 sm:p-10 lg:p-12 pr-11 sm:pr-12 max-w-2xl space-y-2.5 sm:space-y-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-xs text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase max-w-full truncate">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {lang === "bn" ? currentSlide.badgeBn : currentSlide.badgeEn}
                </span>
              </span>

              <h1 className="text-xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight break-words">
                {lang === "bn" ? currentSlide.titleBn : currentSlide.titleEn}
              </h1>

              <p className="text-xs sm:text-sm lg:text-base text-zinc-200 leading-relaxed max-w-xl break-words">
                {lang === "bn"
                  ? currentSlide.subtitleBn
                  : currentSlide.subtitleEn}
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (currentSlide.targetCategory) {
                      onSelectCategory(currentSlide.targetCategory);
                    }
                  }}
                  className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-white text-zinc-900 hover:bg-zinc-100 text-xs sm:text-sm font-bold transition cursor-pointer"
                >
                  {lang === "bn" ? currentSlide.ctaBn : currentSlide.ctaEn}
                </button>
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

                <div className="absolute bottom-3 left-4 sm:left-10 z-10 flex items-center gap-1.5">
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