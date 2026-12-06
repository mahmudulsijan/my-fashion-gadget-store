"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Search,
  SlidersHorizontal,
  X,
  ShoppingBag,
} from "lucide-react";

interface StoreProduct {
  id: string;
  _id?: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  images?: string[];
  category?: string;
  subCategory?: string;
  description?: string;
  stock?: number;
  inStock?: boolean;
  flashSale?: boolean;
  createdAt?: string;
}

type SortType = "relevance" | "price_asc" | "price_desc" | "newest";

function normalizeProduct(raw: any): StoreProduct {
  const id = String(raw.id || raw._id || "");
  const fallbackImg =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images[0]
      : raw.image || "/placeholder.png";

  return {
    id,
    name: String(raw.name || "Untitled Product"),
    price: Number(raw.price || 0),
    originalPrice: raw.originalPrice ? Number(raw.originalPrice) : undefined,
    image: fallbackImg,
    category: raw.category ? String(raw.category) : "",
    subCategory: raw.subCategory ? String(raw.subCategory) : "",
    description: raw.description ? String(raw.description) : "",
    stock: typeof raw.stock === "number" ? raw.stock : undefined,
    inStock: typeof raw.inStock === "boolean" ? raw.inStock : true,
    flashSale: Boolean(raw.flashSale),
    createdAt: raw.createdAt || "",
  };
}

function SearchResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get("q") || "";
  const initialCategory = searchParams.get("category") || "all";

  const [query, setQuery] = useState(initialQuery);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<SortType>("relevance");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLight, setIsLight] = useState(true);

  // Sync theme preference if stored
  useEffect(() => {
    try {
      const savedTheme =
        localStorage.getItem("theme") ||
        localStorage.getItem("store_theme") ||
        localStorage.getItem("maveron_theme");
      if (savedTheme === "dark") {
        setIsLight(false);
      } else if (savedTheme === "light") {
        setIsLight(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Keep state synced when URL query params change
  useEffect(() => {
    const q = searchParams.get("q") || "";
    const cat = searchParams.get("category") || "all";
    setQuery(q);
    setInputValue(q);
    setSelectedCategory(cat);
  }, [searchParams]);
// Fetch products from API with localStorage fallback
  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.products)
            ? data.products
            : [];
          if (active && list.length > 0) {
            setProducts(list.map(normalizeProduct).filter((p: any) => p.id));
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to localStorage below
      }

      try {
        const possibleKeys = [
          "maveron_products",
          "store_products",
          "products",
          "custom_products",
        ];
        for (const key of possibleKeys) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0 && active) {
              setProducts(parsed.map(normalizeProduct).filter((p: any) => p.id));
              break;
            }
          }
        }
      } catch {
        // ignore parse error
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  // Derive available categories from loaded products
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p: any) => {
      const cat = (p.subCategory || p.category || "").trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [products]);
  
  // Filter and sort matching products
  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase();

    const matched = products.filter((item) => {
      const itemCat = (item.subCategory || item.category || "").toLowerCase();
      const targetCat = selectedCategory.toLowerCase();

      const categoryMatch =
        selectedCategory === "all" ||
        itemCat === targetCat ||
        (item.category || "").toLowerCase() === targetCat;

      if (!categoryMatch) return false;

      if (!term) return true;

      return (
        item.name.toLowerCase().includes(term) ||
        itemCat.includes(term) ||
        (item.category || "").toLowerCase().includes(term) ||
        (item.description || "").toLowerCase().includes(term)
      );
    });

    const sorted = [...matched];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "newest") {
      sorted.sort((a, b) =>
        (b.createdAt || "").localeCompare(a.createdAt || "")
      );
    }

    return sorted;
  }, [products, query, selectedCategory, sortBy]);

  const updateSearchUrl = (newQuery: string, newCategory: string) => {
    const params = new URLSearchParams();
    if (newQuery.trim()) params.set("q", newQuery.trim());
    if (newCategory && newCategory !== "all") {
      params.set("category", newCategory);
    }
    const qs = params.toString();
    router.replace(qs ? `/search?${qs}` : "/search");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(inputValue);
    updateSearchUrl(inputValue, selectedCategory);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    updateSearchUrl(query, cat);
  };

  return (
    <div
      className={`min-h-screen w-full overflow-x-hidden ${
        isLight ? "bg-zinc-50 text-zinc-900" : "bg-[#0B0B0F] text-zinc-100"
      }`}
    >
      {/* Top Search Header */}
      <header
        className={`sticky top-0 z-30 border-b ${
          isLight
            ? "bg-white border-zinc-200"
            : "bg-[#111116] border-zinc-800"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center gap-2.5 sm:gap-4">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs sm:text-sm font-medium shrink-0 transition ${
              isLight
                ? "border-zinc-200 hover:bg-zinc-100 text-zinc-800"
                : "border-zinc-800 hover:bg-zinc-900 text-zinc-200"
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Store</span>
          </Link>

          <form
            onSubmit={handleFormSubmit}
            className={`flex-1 flex items-center rounded-lg border overflow-hidden min-w-0 ${
              isLight
                ? "bg-zinc-50 border-zinc-300 focus-within:border-zinc-900"
                : "bg-zinc-900 border-zinc-700 focus-within:border-zinc-400"
            }`}
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Search products by name or category..."
              autoFocus
              className="w-full min-w-0 bg-transparent px-3 sm:px-4 py-2 text-xs sm:text-sm outline-none"
            />

            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue("");
                  setQuery("");
                  updateSearchUrl("", selectedCategory);
                }}
                aria-label="Clear search"
                className="px-2 text-zinc-400 hover:text-zinc-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <button
              type="submit"
              className={`px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 transition ${
                isLight
                  ? "bg-zinc-900 text-white hover:bg-zinc-800"
                  : "bg-zinc-100 text-zinc-900 hover:bg-white"
              }`}
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-7">
        {/* Result Summary & Sort Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h1 className="text-base sm:text-xl font-bold tracking-tight">
              {query.trim()
                ? `Search results for "${query.trim()}"`
                : "All Products"}
            </h1>
            <p className="text-xs sm:text-sm opacity-70 mt-0.5">
              {loading
                ? "Loading products..."
                : `${filteredProducts.length} ${
                    filteredProducts.length === 1 ? "product" : "products"
                  } found`}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <SlidersHorizontal className="w-4 h-4 opacity-60 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortType)}
              aria-label="Sort results"
              className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium outline-none cursor-pointer ${
                isLight
                  ? "bg-white border-zinc-300 text-zinc-800"
                  : "bg-zinc-900 border-zinc-700 text-zinc-200"
              }`}
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </div>

        {/* Category Filter Strip */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto py-3.5 no-scrollbar">
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer transition ${
                selectedCategory === "all"
                  ? isLight
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-zinc-100 text-zinc-900 border-zinc-100"
                  : isLight
                  ? "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                  : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800"
              }`}
            >
              All Categories
            </button>

            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer transition ${
                  selectedCategory.toLowerCase() === cat.toLowerCase()
                    ? isLight
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-zinc-100 text-zinc-900 border-zinc-100"
                    : isLight
                    ? "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                    : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 mt-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-3 space-y-3 animate-pulse ${
                  isLight
                    ? "bg-white border-zinc-200"
                    : "bg-zinc-900 border-zinc-800"
                }`}
              >
                <div className="aspect-square rounded-lg bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-3.5 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 mt-4">
            {filteredProducts.map((product) => {
              const isOutOfStock =
                product.inStock === false ||
                (typeof product.stock === "number" && product.stock <= 0);
              const hasDiscount =
                product.originalPrice && product.originalPrice > product.price;
              const discountPct = hasDiscount
                ? Math.round(
                    ((product.originalPrice! - product.price) /
                      product.originalPrice!) *
                      100
                  )
                : 0;

              return (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className={`group rounded-xl border overflow-hidden flex flex-col transition ${
                    isLight
                      ? "bg-white border-zinc-200 hover:border-zinc-400"
                      : "bg-[#121217] border-zinc-800 hover:border-zinc-600"
                  }`}
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />

                    {hasDiscount && discountPct > 0 && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                        -{discountPct}%
                      </span>
                    )}

                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <span className="px-2.5 py-1 rounded bg-zinc-900 text-white text-xs font-semibold">
                          Out of Stock
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      {(product.subCategory || product.category) && (
                        <p className="text-[11px] opacity-60 truncate">
                          {product.subCategory || product.category}
                        </p>
                      )}
                      <h2 className="text-xs sm:text-sm font-semibold line-clamp-2 mt-0.5 leading-snug">
                        {product.name}
                      </h2>
                    </div>

                    <div className="flex items-baseline justify-between gap-2 pt-1">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-base font-bold">
                          ৳{product.price}
                        </span>
                        {hasDiscount && (
                          <span className="text-[11px] line-through opacity-50">
                            ৳{product.originalPrice}
                          </span>
                        )}
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded ${
                          isLight
                            ? "bg-zinc-100 text-zinc-800 group-hover:bg-zinc-900 group-hover:text-white"
                            : "bg-zinc-800 text-zinc-200 group-hover:bg-zinc-100 group-hover:text-zinc-900"
                        } transition`}
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span className="hidden sm:inline">View</span>
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div
            className={`mt-6 rounded-xl border p-8 sm:p-12 text-center space-y-3 ${
              isLight
                ? "bg-white border-zinc-200"
                : "bg-[#121217] border-zinc-800"
            }`}
          >
            <p className="text-sm sm:text-base font-semibold">
              No products matched your search.
            </p>
            <p className="text-xs sm:text-sm opacity-70 max-w-md mx-auto">
              Try checking your spelling, using a more general keyword, or
              switching back to All Categories.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setInputValue("");
                  setQuery("");
                  setSelectedCategory("all");
                  updateSearchUrl("", "all");
                }}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition ${
                  isLight
                    ? "bg-zinc-900 text-white hover:bg-zinc-800"
                    : "bg-zinc-100 text-zinc-900 hover:bg-white"
                }`}
              >
                Reset Search & Filters
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm opacity-70">
          Loading search...
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}