"use client";

import React from "react";
import Link from "next/link";
import { Heart, Eye, Star, ShoppingBag } from "lucide-react";

export interface StorefrontProduct {
  id: string;
  name: string;
  category: "fashion" | "gadget";
  subCategory: string;
  price: number;
  oldPrice?: number;
  image: string;
  secondaryImage?: string;
  colors?: string[];
  sizes?: string[];
  stock?: number;
  ratingAvg?: number;
  reviewCount?: number;
}

interface ProductCardProps {
  product: StorefrontProduct;
  index?: number;
  isLight: boolean;
  lang: "en" | "bn";
  categoryLabel: string;
  isWishlisted: boolean;
  isHovered: boolean;
  selectedColor?: string;
  selectedSize?: string;
  sizeError?: boolean;
  activeImage: string;
  viewMode: "grid" | "list";
  onHoverChange: (id: string | null) => void;
  onSelectColor?: (productId: string, color: string) => void;
  onSelectSize?: (productId: string, size: string) => void;
  onToggleWishlist: (product: StorefrontProduct) => void;
  onQuickView: (product: StorefrontProduct) => void;
  onAddToCart: (product: StorefrontProduct) => void;
  onNavigateProduct: () => void;
}

export default function ProductCard({
  product,
  index = 0,
  isLight,
  lang,
  categoryLabel,
  isWishlisted,
  isHovered,
  selectedColor,
  selectedSize,
  sizeError = false,
  activeImage,
  viewMode,
  onHoverChange,
  onSelectColor,
  onSelectSize,
  onToggleWishlist,
  onQuickView,
  onAddToCart,
  onNavigateProduct,
}: ProductCardProps) {
  const stockNum = typeof product.stock === "number" ? product.stock : 10;
  const isOutOfStock = stockNum <= 0;
  const isLowStock = !isOutOfStock && stockNum > 0 && stockNum <= 3;

  const discountPct =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : null;

  const cardSurface = isLight
    ? "bg-white border border-zinc-200/90 hover:border-zinc-400 text-zinc-900"
    : "bg-[#121216] border border-zinc-800/90 hover:border-zinc-600 text-zinc-100";

  const mutedText = isLight ? "text-zinc-500" : "text-zinc-400";
  const primaryBtn = isLight
    ? "bg-zinc-900 hover:bg-zinc-800 text-white"
    : "bg-zinc-100 hover:bg-white text-zinc-950";
  const secondaryBtn = isLight
    ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200"
    : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800";

  const showSizeHighlight = Boolean(sizeError && !selectedSize);

  return (
    <div
      onMouseEnter={() => onHoverChange(product.id)}
      onMouseLeave={() => onHoverChange(null)}
      className={`group rounded-xl transition-colors duration-150 ${cardSurface} ${
        viewMode === "grid"
          ? "flex flex-col justify-between p-2.5 sm:p-3"
          : "flex flex-col sm:flex-row items-center gap-4 p-3 sm:p-4"
      }`}
    >
      {/* Image Box */}
      <div
        className={`relative overflow-hidden rounded-lg ${
          isLight ? "bg-zinc-100" : "bg-zinc-900"
        } ${
          viewMode === "grid"
            ? "aspect-[4/5] w-full"
            : "w-full sm:w-32 aspect-square shrink-0"
        }`}
      >
        <Link
          href={`/products/${product.id}`}
          onClick={onNavigateProduct}
          className="block w-full h-full"
        >
          <img
            src={activeImage}
            alt={product.name}
            loading={index < 4 ? "eager" : "lazy"}
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {/* Top-Left Badges */}
        <div className="absolute top-2 left-2 z-10 flex flex-wrap items-center gap-1">
          {discountPct && !isOutOfStock && (
            <span className="px-2 py-0.5 rounded-md bg-zinc-950/90 text-white text-[10px] font-bold tracking-tight">
              -{discountPct}%
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
              {lang === "bn" ? "স্টক শেষ" : "Sold Out"}
            </span>
          )}
          {isLowStock && (
            <span className="px-2 py-0.5 rounded-md bg-amber-500 text-zinc-950 text-[10px] font-bold">
              {lang === "bn" ? `মাত্র ${stockNum}টি` : `${stockNum} left`}
            </span>
          )}
        </div>

        {/* Top-Right Quick Actions */}
        <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onToggleWishlist(product)}
            aria-label="Toggle wishlist"
            className={`w-7 h-7 rounded-md flex items-center justify-center transition cursor-pointer ${
              isLight
                ? "bg-white/95 border border-zinc-200 hover:bg-zinc-100"
                : "bg-zinc-950/90 border border-zinc-800 hover:bg-zinc-900"
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isWishlisted ? "fill-rose-500 text-rose-500" : mutedText
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label="Quick view"
            className={`hidden sm:flex w-7 h-7 rounded-md items-center justify-center transition cursor-pointer ${
              isLight
                ? "bg-white/95 border border-zinc-200 hover:bg-zinc-100"
                : "bg-zinc-950/90 border border-zinc-800 hover:bg-zinc-900"
            }`}
          >
            <Eye className={`w-3.5 h-3.5 ${mutedText}`} />
          </button>
        </div>

        {/* Subtle Hover Bar on Desktop */}
        {isHovered && !isOutOfStock && viewMode === "grid" && (
          <div className="hidden sm:block absolute inset-x-2 bottom-2 z-10">
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className={`w-full py-1.5 rounded-md text-[11px] font-bold shadow flex items-center justify-center gap-1 transition cursor-pointer ${primaryBtn}`}
            >
              <ShoppingBag className="w-3 h-3" />
              <span>{lang === "bn" ? "কুইক কার্ট" : "Quick Add"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Product Info & Controls */}
      <div
        className={`flex-1 flex flex-col justify-between w-full ${
          viewMode === "grid" ? "pt-2.5" : ""
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider truncate ${mutedText}`}
            >
              {categoryLabel}
            </span>

            {typeof product.ratingAvg === "number" &&
              (product.reviewCount || 0) > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{product.ratingAvg.toFixed(1)}</span>
                </span>
              )}
          </div>

          <Link
            href={`/products/${product.id}`}
            onClick={onNavigateProduct}
            className="font-semibold text-xs sm:text-sm leading-snug line-clamp-1 hover:underline block"
          >
            {product.name}
          </Link>

          {/* Price Row */}
          <div className="flex items-baseline gap-1.5 pt-0.5">
            <span className="text-sm sm:text-[15px] font-extrabold tracking-tight">
              ৳{product.price.toLocaleString()}
            </span>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className={`text-[11px] line-through ${mutedText}`}>
                ৳{product.oldPrice.toLocaleString()}
              </span>
            )}
          </div>

          {/* Compact Size Selector (if fashion sizes exist) */}
          {product.sizes && product.sizes.length > 0 && onSelectSize && (
            <div
              className={`mt-1 rounded-md p-1 transition ${
                showSizeHighlight
                  ? "ring-2 ring-red-500 bg-red-500/10"
                  : ""
              }`}
            >
              <div className="flex items-center gap-1 flex-wrap">
                {product.sizes.slice(0, 4).map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onSelectSize(product.id, sz)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${
                        active
                          ? isLight
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-zinc-100 text-zinc-950 border-zinc-100"
                          : showSizeHighlight
                          ? isLight
                            ? "bg-white text-red-700 border-red-400"
                            : "bg-zinc-900 text-red-400 border-red-500/60"
                          : isLight
                          ? "bg-zinc-50 text-zinc-600 border-zinc-200 hover:border-zinc-400"
                          : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-600"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              {showSizeHighlight && (
                <p className="mt-1 text-[10px] font-semibold text-red-500">
                  {lang === "bn" ? "সাইজ সিলেক্ট করুন" : "Select a size"}
                </p>
              )}
            </div>
          )}

          {/* Compact Color Selector (if colors exist) */}
          {product.colors && product.colors.length > 0 && onSelectColor && (
            <div className="flex items-center gap-1 pt-1 flex-wrap">
              {product.colors.slice(0, 4).map((col) => {
                const active = (selectedColor || product.colors?.[0]) === col;
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onSelectColor(product.id, col)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                      active
                        ? isLight
                          ? "bg-zinc-900 text-white border-zinc-900"
                          : "bg-zinc-100 text-zinc-950 border-zinc-100"
                        : isLight
                        ? "bg-zinc-50 text-zinc-600 border-zinc-200 hover:border-zinc-400"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-600"
                    }`}
                  >
                    {col}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Action Buttons */}
        <div className="pt-2.5 flex items-center gap-1.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => onAddToCart(product)}
            className={`flex-1 disabled:opacity-45 text-xs font-bold py-2 px-2.5 rounded-lg transition cursor-pointer disabled:cursor-not-allowed ${primaryBtn}`}
          >
            {isOutOfStock
              ? lang === "bn"
                ? "স্টক শেষ"
                : "Out of Stock"
              : lang === "bn"
              ? "কার্টে যোগ করুন"
              : "Add to Cart"}
          </button>

          <Link
            href={`/products/${product.id}`}
            onClick={onNavigateProduct}
            className={`text-xs font-semibold py-2 px-2.5 rounded-lg transition shrink-0 ${secondaryBtn}`}
          >
            {lang === "bn" ? "দেখুন" : "View"}
          </Link>
        </div>
      </div>
    </div>
  );
}
