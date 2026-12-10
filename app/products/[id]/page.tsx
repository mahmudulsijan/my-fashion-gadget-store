"use client";

import React, {
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Zap,
  Star,
  Plus,
  CheckCircle2,
  Camera,
  Sun,
  Moon,
  X,
  ZoomIn,
  Share2,
  Check,
  Sparkles,
} from "lucide-react";

type ApiProduct = {
  id: string;
  name: string;
  category: "fashion" | "gadget";
  subCategory: string;
  price: number;
  oldPrice?: number;
  images: string[];
  colorImages?: Record<string, string>;
  badge: string;
  sizes?: string[];
  colors?: string[];
  specs?: string;
  description?: string;
  stock: number;
};

type ProductReview = {
  id: string;
  productId?: string;
  name: string;
  rating: number;
  comment: string;
  photo?: string;
  status?: string;
  createdAt?: string;
};

type Lang = "en" | "bn";
type ThemeMode = "night" | "light";
type ReviewFilter = "all" | "photo" | "5star";

const BRAND_NAME = "MAVÉRON";

const CATEGORY_BN: Record<string, string> = {
  "Men's Fashion": "মেনস ফ্যাশন",
  "Women's Fashion": "উইমেনস ফ্যাশন",
  "Men's Footwear": "মেনস ফুটওয়্যার",
  "Women's Footwear": "উইমেনস ফুটওয়্যার",
  Gadgets: "গ্যাজেটস",
  "Beauty Products": "বিউটি প্রোডাক্টস",
  "Mobile Accessories": "মোবাইল অ্যাক্সেসরিজ",
};

function parseStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          return String(obj.name || obj.color || obj.label || "").trim();
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof val === "string" && val.trim()) {
    return val
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function resolveColorImages(
  item: Record<string, unknown>,
  colors: string[],
  images: string[]
): Record<string, string> {
  const map: Record<string, string> = {};

  if (item?.colorImages && typeof item.colorImages === "object") {
    for (const [k, v] of Object.entries(
      item.colorImages as Record<string, unknown>
    )) {
      const key = k.trim().toLowerCase();
      if (key && typeof v === "string" && v.trim()) {
        map[key] = v.trim();
      }
    }
  }

  if (Array.isArray(item?.colors)) {
    for (const c of item.colors) {
      if (c && typeof c === "object") {
        const obj = c as Record<string, unknown>;
        const key = String(obj.name || obj.color || obj.label || "")
          .trim()
          .toLowerCase();
        const img = String(obj.image || obj.url || obj.src || "").trim();
        if (key && img) map[key] = img;
      }
    }
  }

  if (Array.isArray(item?.variants)) {
    for (const v of item.variants) {
      if (v && typeof v === "object") {
        const obj = v as Record<string, unknown>;
        const key = String(obj.color || obj.name || "")
          .trim()
          .toLowerCase();
        const img = String(obj.image || obj.url || "").trim();
        if (key && img) map[key] = img;
      }
    }
  }

  colors.forEach((col, idx) => {
    const key = col.trim().toLowerCase();
    if (!map[key] && images[idx]) {
      map[key] = images[idx];
    }
  });

  return map;
}

function sanitizeReviews(raw: unknown): ProductReview[] {
  if (!Array.isArray(raw)) return [];
  const blocked = new Set([
    "demo",
    "test",
    "sample",
    "admin",
    "anonymous",
    "john doe",
    "jane doe",
  ]);
  return raw
    .filter((entry): entry is Record<string, unknown> =>
      Boolean(entry && typeof entry === "object")
    )
    .filter((item) => {
      const statusVal = String(item.status || "").trim().toLowerCase();
      if (item.approved === false) return false;
      if (statusVal && statusVal !== "approved") return false;
      return true;
    })
    .map((item, idx) => {
      const name = String(item.name || "").trim();
      const comment = String(item.comment || "").trim();
      const num = Number(item.rating);
      const rating =
        Number.isFinite(num) && num >= 1 && num <= 5 ? Math.round(num) : 5;
      const photo =
        typeof item.photo === "string" && item.photo.trim().length > 0
          ? item.photo.trim()
          : undefined;
      const rawPid =
        item.productId ??
        item.product_id ??
        (item.product && typeof item.product === "object"
          ? (item.product as Record<string, unknown>).id ||
            (item.product as Record<string, unknown>)._id
          : undefined);
      const productId =
        typeof rawPid === "string" || typeof rawPid === "number"
          ? String(rawPid).trim()
          : undefined;
      const status =
        typeof item.status === "string" && item.status.trim().length > 0
          ? item.status.trim()
          : "approved";
      const createdAt =
        typeof item.createdAt === "string" && item.createdAt.trim().length > 0
          ? item.createdAt.trim()
          : undefined;

      return {
        id:
          typeof item.id === "string" && item.id.trim().length > 0
            ? item.id.trim()
            : typeof item._id === "string" && item._id.trim().length > 0
            ? item._id.trim()
            : `pr-${productId || "unknown"}-${idx}-${name}`,
        productId,
        name,
        rating,
        comment,
        photo,
        status,
        createdAt,
      };
    })
    .filter(
      (r) =>
        Boolean(r.productId) &&
        r.name.length > 0 &&
        r.comment.length > 0 &&
        !blocked.has(r.name.toLowerCase())
    );
}

async function uploadReviewImageToCloudinary(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", "maveron/reviews");

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  const uploadedUrl = String(
    data?.url || data?.secure_url || data?.data?.url || ""
  ).trim();

  if (!res.ok || !uploadedUrl.startsWith("http")) {
    throw new Error(
      String(data?.message || data?.error || "Cloudinary upload failed")
    );
  }

  return uploadedUrl;
}

function mapProduct(item: Record<string, unknown>, idx: number): ApiProduct {
  const rawCategory = String(item.category || "").toLowerCase();
  const subCategory = String(
    item.subCategory ||
      (rawCategory.includes("gadget") || rawCategory.includes("mobile")
        ? "Gadgets"
        : "Men's Fashion")
  );
  const category: "fashion" | "gadget" =
    rawCategory.includes("gadget") ||
    rawCategory.includes("mobile") ||
    subCategory.toLowerCase().includes("gadget") ||
    subCategory.toLowerCase().includes("mobile")
      ? "gadget"
      : "fashion";

  const imgs: string[] = [];
  const rawImages = parseStringArray(item.images);
  for (const u of rawImages) {
    if (!imgs.includes(u)) imgs.push(u);
  }
  if (typeof item.image === "string" && item.image.trim()) {
    const mainImg = item.image.trim();
    if (!imgs.includes(mainImg)) {
      imgs.unshift(mainImg);
    }
  }
  if (typeof item.secondaryImage === "string" && item.secondaryImage.trim()) {
    const secImg = item.secondaryImage.trim();
    if (!imgs.includes(secImg)) imgs.push(secImg);
  }
  if (Array.isArray(item.variants)) {
    for (const v of item.variants) {
      if (v && typeof v === "object") {
        const vImg = String(
          (v as Record<string, unknown>).image ||
            (v as Record<string, unknown>).url ||
            ""
        ).trim();
        if (vImg && !imgs.includes(vImg)) imgs.push(vImg);
      }
    }
  }
  if (imgs.length === 0) {
    imgs.push("/hero-banner.jpg");
  }

  const explicitSizes = parseStringArray(item.sizes);
  const parsedSizes =
    explicitSizes.length > 0
      ? explicitSizes
      : category === "fashion" && !subCategory.toLowerCase().includes("beauty")
      ? ["M", "L", "XL"]
      : [];

  const parsedColors = parseStringArray(item.colors);
  const colorImages = resolveColorImages(item, parsedColors, imgs);

  const productName = String(item.name || `${BRAND_NAME} Product`);
  const rawDescription =
    typeof item.description === "string" ? item.description.trim() : "";
  const rawSpecs = typeof item.specs === "string" ? item.specs.trim() : "";

  return {
    id: String(item._id || item.id || idx),
    name: productName,
    category,
    subCategory,
    price: Number(item.price) || 0,
    oldPrice:
      item.oldPrice !== undefined &&
      item.oldPrice !== null &&
      Number(item.oldPrice) > 0
        ? Number(item.oldPrice)
        : undefined,
    images: imgs,
    colorImages,
    badge: String(item.badge || `${BRAND_NAME} Edit`),
    sizes: parsedSizes.length > 0 ? parsedSizes : undefined,
    colors: parsedColors.length > 0 ? parsedColors : undefined,
    specs: rawSpecs || undefined,
    description: rawDescription || undefined,
    stock: item.stock !== undefined ? Math.max(0, Number(item.stock)) : 10,
  };
}

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const routeId = String(params?.id || "").trim();

  const [isMounted, setIsMounted] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [themeMode, setThemeMode] = useState<ThemeMode>("night");

  const [allProducts, setAllProducts] = useState<ApiProduct[]>([]);
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundItem, setNotFoundItem] = useState(false);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState("50% 50%");

  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [sizeError, setSizeError] = useState<boolean>(false);
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revPhoto, setRevPhoto] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [lightboxImg, setLightboxImg] = useState<{
    src: string;
    caption: string;
  } | null>(null);

  const isLight = isMounted && themeMode === "light";
  const activeProductId = useMemo(
    () => String(product?.id || routeId || "").trim(),
    [product?.id, routeId]
  );

  const t = {
    pageBg: isLight
      ? "bg-[#F4F4F6] text-[#111114]"
      : "bg-[#09090B] text-[#F4F4F5]",
    headerBg: isLight
      ? "bg-white/95 backdrop-blur-md border-b border-zinc-200"
      : "bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-800",
    surface: isLight
      ? "bg-white border border-zinc-200"
      : "bg-[#121216] border border-zinc-800",
    surfaceAlt: isLight
      ? "bg-zinc-100 border border-zinc-200"
      : "bg-zinc-900 border border-zinc-800",
    pillBtn: isLight
      ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border border-zinc-300"
      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700",
    input: isLight
      ? "bg-zinc-100 border border-zinc-300 text-[#111114] placeholder:text-zinc-500"
      : "bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-500",
    titleText: isLight ? "text-[#111114]" : "text-white",
    bodyText: isLight ? "text-zinc-700" : "text-zinc-300",
    mutedText: isLight ? "text-zinc-500" : "text-zinc-400",
    cta: isLight
      ? "bg-gradient-to-b from-[#27272A] via-[#18181B] to-[#09090B] text-white"
      : "bg-gradient-to-b from-zinc-100 via-zinc-200 to-zinc-400 text-zinc-950",
    chipActive: isLight
      ? "bg-[#18181B] text-white border-[#18181B]"
      : "bg-white text-zinc-950 border-white",
    chipIdle: isLight
      ? "bg-zinc-100 text-zinc-700 border-zinc-200"
      : "bg-zinc-900 text-zinc-300 border-zinc-800",
  };

  useEffect(() => {
    setIsMounted(true);
    try {
      const savedTheme = localStorage.getItem("maveron_theme_mode");
      if (savedTheme === "night" || savedTheme === "light") {
        setThemeMode(savedTheme);
        document.documentElement.setAttribute("data-maveron-theme", savedTheme);
      }
      const savedLang = localStorage.getItem("maveron_store_lang");
      if (savedLang === "en" || savedLang === "bn") {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }
  }, []);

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
      document.documentElement.style.backgroundColor =
        next === "light" ? "#F4F4F6" : "#09090B";
    } catch {
      // ignore
    }
  };

  const catLabelText = (label: string) =>
    isMounted && lang === "bn" ? CATEGORY_BN[label] || label : label;

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFoundItem(false);
      try {
        const res = await fetch(`/api/products?t=${Date.now()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;

        if (data.success && Array.isArray(data.products)) {
          const list = data.products.map(
            (item: Record<string, unknown>, i: number) => mapProduct(item, i)
          );
          setAllProducts(list);
          const found =
            list.find((p: ApiProduct) => String(p.id).trim() === routeId) ||
            null;
          if (found) {
            setProduct(found);
            setActiveImgIdx(0);
            setQuantity(1);
            setSelectedSize("");
            setSizeError(false);
            setSelectedColor(found.colors?.[0] || "");
          } else {
            setProduct(null);
            setNotFoundItem(true);
          }
        } else {
          setNotFoundItem(true);
        }
      } catch {
        if (active) setNotFoundItem(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (routeId) load();
    return () => {
      active = false;
    };
  }, [routeId]);

  useEffect(() => {
    if (!activeProductId) return;
    let active = true;
    const targetId = activeProductId;

    async function loadApprovedProductReviews() {
      setReviews([]);
      try {
        localStorage.removeItem(`maveron_reviews_${targetId}`);
      } catch {
        // ignore
      }

      try {
        const res = await fetch(
          `/api/reviews?productId=${encodeURIComponent(targetId)}&t=${Date.now()}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (active && res.ok && data?.success && Array.isArray(data.reviews)) {
          const strictProductReviews = sanitizeReviews(data.reviews).filter(
            (r) => String(r.productId || "").trim() === targetId
          );
          setReviews(strictProductReviews);
          return;
        }
      } catch {
        // ignore error
      }

      if (active) {
        setReviews([]);
      }
    }

    void loadApprovedProductReviews();
    return () => {
      active = false;
    };
  }, [activeProductId]);

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = window.location.href;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleSelectColor = (col: string) => {
    setSelectedColor(col);
    if (!product) return;

    const key = col.trim().toLowerCase();
    const mappedImg = product.colorImages?.[key];

    if (mappedImg) {
      const foundIdx = product.images.findIndex((u) => u === mappedImg);
      if (foundIdx >= 0) {
        setActiveImgIdx(foundIdx);
        return;
      }
    }

    const colorIdx = product.colors
      ? product.colors.findIndex((c) => c.trim().toLowerCase() === key)
      : -1;

    if (colorIdx >= 0 && product.images[colorIdx]) {
      setActiveImgIdx(colorIdx);
    } else if (colorIdx > 0 && product.images.length > 1) {
      setActiveImgIdx(colorIdx % product.images.length);
    }
  };

  const frequentlyBoughtTogether = useMemo(() => {
    if (!product) return [];
    const seenIds = new Set<string>([String(product.id).trim()]);
    const others = allProducts.filter((p) => {
      const pid = String(p.id).trim();
      if (!pid || seenIds.has(pid)) return false;
      seenIds.add(pid);
      return true;
    });
    const sameSub = others.filter((p) => p.subCategory === product.subCategory);
    const sameCat = others.filter(
      (p) =>
        p.category === product.category && p.subCategory !== product.subCategory
    );
    return [...sameSub, ...sameCat, ...others].slice(0, 2);
  }, [allProducts, product]);

  const bundleItems = useMemo(() => {
    if (!product) return [];
    const combined = [product, ...frequentlyBoughtTogether];
    return combined.filter(
      (item, idx, arr) =>
        item &&
        arr.findIndex((x) => String(x.id).trim() === String(item.id).trim()) ===
          idx
    );
  }, [product, frequentlyBoughtTogether]);

  const bundleTotals = useMemo(() => {
    const totalNow = bundleItems.reduce((sum, item) => sum + item.price, 0);
    const totalOld = bundleItems.reduce(
      (sum, item) =>
        sum +
        (item.oldPrice && item.oldPrice > item.price
          ? item.oldPrice
          : item.price),
      0
    );
    const savings = Math.max(0, totalOld - totalNow);
    return { totalNow, savings };
  }, [bundleItems]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const excluded = new Set<string>([
      String(product.id).trim(),
      ...frequentlyBoughtTogether.map((x) => String(x.id).trim()),
    ]);
    const candidates = allProducts.filter(
      (p) => !excluded.has(String(p.id).trim())
    );
    const sameSub = candidates.filter((p) => p.subCategory === product.subCategory);
    const sameCat = candidates.filter(
      (p) =>
        p.category === product.category && p.subCategory !== product.subCategory
    );
    return [...sameSub, ...sameCat, ...candidates].slice(0, 4);
  }, [allProducts, product, frequentlyBoughtTogether]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const ratingBreakdown = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[star] = (counts[star] || 0) + 1;
    }
    return counts;
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (reviewFilter === "photo") {
      return reviews.filter((r) => Boolean(r.photo));
    }
    if (reviewFilter === "5star") {
      return reviews.filter((r) => r.rating === 5);
    }
    return reviews;
  }, [reviews, reviewFilter]);

  const displayedMainImage = useMemo(() => {
    if (!product) return "/hero-banner.jpg";
    return (
      product.images[activeImgIdx] || product.images[0] || "/hero-banner.jpg"
    );
  }, [product, activeImgIdx]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(
      100,
      Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)
    );
    const y = Math.min(
      100,
      Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)
    );
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  };

  const pushToCartStorage = (
    targetProduct: ApiProduct,
    qty: number,
    optSize?: string,
    optColor?: string,
    openHomeCartDrawer = false
  ) => {
    try {
      if (targetProduct.stock <= 0 || qty <= 0) return false;
      const safeQty = Math.min(targetProduct.stock, qty);
      const raw = localStorage.getItem("maveron_cart");
      const parsed = raw ? JSON.parse(raw) : [];
      const current = Array.isArray(parsed) ? [...parsed] : [];

      const chosenImg =
        (optColor &&
          targetProduct.colorImages?.[optColor.trim().toLowerCase()]) ||
        targetProduct.images[activeImgIdx] ||
        targetProduct.images[0] ||
        "/hero-banner.jpg";

      const cartItemObj = {
        id: targetProduct.id,
        name: targetProduct.name,
        category: targetProduct.category,
        subCategory: targetProduct.subCategory,
        price: targetProduct.price,
        oldPrice: targetProduct.oldPrice,
        image: chosenImg,
        secondaryImage: targetProduct.images[1],
        images: targetProduct.images,
        colorImages: targetProduct.colorImages,
        badge: targetProduct.badge,
        sizes: targetProduct.sizes,
        colors: targetProduct.colors,
        specs: targetProduct.specs,
        description: targetProduct.description,
        stock: targetProduct.stock,
      };

      const normalizedSize = (optSize || "").trim() || undefined;
      const normalizedColor = (optColor || "").trim() || undefined;

      const idx = current.findIndex(
        (entry: {
          id?: string;
          productId?: string;
          product?: { id?: string; _id?: string };
          selectedOption?: string;
          size?: string;
          selectedColor?: string;
          color?: string;
        }) => {
          const entryProdId = String(
            entry?.product?.id ||
              entry?.product?._id ||
              entry?.id ||
              entry?.productId ||
              ""
          ).trim();
          const entrySize = String(
            entry?.selectedOption || entry?.size || ""
          ).trim();
          const entryColor = String(
            entry?.selectedColor || entry?.color || ""
          ).trim();
          return (
            entryProdId === String(targetProduct.id).trim() &&
            entrySize === (normalizedSize || "") &&
            entryColor === (normalizedColor || "")
          );
        }
      );

      if (idx > -1) {
        const existingQty = Number(current[idx]?.quantity || 0);
        current[idx] = {
          ...current[idx],
          product: {
            ...(current[idx]?.product || {}),
            ...cartItemObj,
          },
          quantity: Math.min(targetProduct.stock, existingQty + safeQty),
          selectedOption: normalizedSize,
          selectedColor: normalizedColor,
        };
      } else {
        current.push({
          product: cartItemObj,
          quantity: safeQty,
          selectedOption: normalizedSize,
          selectedColor: normalizedColor,
        });
      }

      const payloadItem = {
        product: cartItemObj,
        quantity: safeQty,
        selectedOption: normalizedSize,
        selectedColor: normalizedColor,
      };

      localStorage.setItem("maveron_cart", JSON.stringify(current));

      try {
        sessionStorage.setItem(
          "maveron_pending_checkout",
          JSON.stringify(payloadItem)
        );
        localStorage.setItem(
          "maveron_pending_checkout",
          JSON.stringify(payloadItem)
        );
        if (openHomeCartDrawer) {
          sessionStorage.setItem("maveron_open_cart_drawer", "1");
        }
      } catch {
        // ignore
      }

      if (openHomeCartDrawer) {
        window.setTimeout(() => {
          window.location.assign("/?cart=open#cart");
        }, 180);
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleAddCurrentToCart = () => {
    if (!product || product.stock <= 0) return;

    const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
    if (hasSizes && !selectedSize.trim()) {
      setSizeError(true);
      return;
    }

    setSizeError(false);
    const saved = pushToCartStorage(
      product,
      Math.min(product.stock, quantity),
      selectedSize || undefined,
      selectedColor || undefined,
      true
    );
    if (saved) {
      setAddedNotice(true);
      window.setTimeout(() => setAddedNotice(false), 2200);
    }
  };

  const handleBuyNow = () => {
    if (!product || product.stock <= 0) return;

    const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
    if (hasSizes && !selectedSize.trim()) {
      setSizeError(true);
      return;
    }

    setSizeError(false);
    pushToCartStorage(
      product,
      Math.min(product.stock, quantity),
      selectedSize || undefined,
      selectedColor || undefined,
      true
    );
  };

  const handleAddBundleToCart = () => {
    if (!product) return;

    const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
    if (hasSizes && !selectedSize.trim()) {
      setSizeError(true);
      return;
    }

    setSizeError(false);
    for (const item of frequentlyBoughtTogether) {
      if (item.stock > 0) {
        pushToCartStorage(item, 1, item.sizes?.[0], item.colors?.[0], false);
      }
    }
    if (product.stock > 0) {
      const saved = pushToCartStorage(
        product,
        1,
        selectedSize || undefined,
        selectedColor || undefined,
        true
      );
      if (saved) {
        setAddedNotice(true);
        window.setTimeout(() => setAddedNotice(false), 2200);
      }
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReviewError("");
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setReviewError(
        lang === "bn"
          ? "৫ MB-এর কম সাইজের বৈধ ছবি নির্বাচন করুন।"
          : "Please select a valid image under 5MB."
      );
      e.target.value = "";
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await uploadReviewImageToCloudinary(file);
      setRevPhoto(url);
    } catch {
      setReviewError(
        lang === "bn"
          ? "ছবি আপলোড করা যায়নি, আবার চেষ্টা করুন।"
          : "Photo upload failed. Please try again."
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingReview || uploadingPhoto) return;
    const scopedPid = String(product?.id || "").trim();
    if (!scopedPid) {
      setReviewError(
        lang === "bn"
          ? "প্রোডাক্ট আইডি পাওয়া যায়নি, পেজ রিফ্রেশ করে আবার চেষ্টা করুন।"
          : "Product ID missing. Please refresh the page and try again."
      );
      return;
    }
    if (!revName.trim() || !revComment.trim()) return;

    setReviewNotice("");
    setReviewError("");
    setSubmittingReview(true);

    const payload = {
      productId: scopedPid,
      productName: product?.name,
      name: revName.trim(),
      rating: revRating,
      comment: revComment.trim(),
      photo: revPhoto || undefined,
      status: "pending",
    };

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setReviewNotice(
          lang === "bn"
            ? "রিভিউ জমা হয়েছে! অনুমোদনের পর এই প্রোডাক্টে দেখা যাবে।"
            : "Review submitted! It will appear here once approved."
        );
        setRevName("");
        setRevComment("");
        setRevRating(5);
        setRevPhoto("");
      } else {
        setReviewError(
          String(
            data?.message ||
              (lang === "bn"
                ? "রিভিউ সাবমিট করা যায়নি, আবার চেষ্টা করুন।"
                : "Could not submit review. Please try again.")
          )
        );
      }
    } catch {
      setReviewError(
        lang === "bn"
          ? "নেটওয়ার্ক সমস্যা হয়েছে, আবার চেষ্টা করুন।"
          : "Network error. Please try again."
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div
        suppressHydrationWarning
        data-theme={isMounted ? themeMode : "night"}
        className={`min-h-screen p-6 max-w-6xl mx-auto ${t.pageBg}`}
      >
        <div
          suppressHydrationWarning
          className={`h-96 rounded-3xl animate-pulse ${
            isLight ? "bg-zinc-200" : "bg-zinc-800"
          }`}
        />
      </div>
    );
  }

  if (notFoundItem || !product) {
    return (
      <div
        suppressHydrationWarning
        data-theme={isMounted ? themeMode : "night"}
        className={`min-h-screen flex items-center justify-center p-4 ${t.pageBg}`}
      >
        <div
          suppressHydrationWarning
          className={`rounded-3xl p-8 max-w-md w-full text-center space-y-4 ${t.surface}`}
        >
          <h1 className={`text-xl font-bold ${t.titleText}`}>
            {isMounted && lang === "bn"
              ? "প্রোডাক্ট পাওয়া যায়নি"
              : "Product Not Found"}
          </h1>
          <p className={`text-sm ${t.mutedText}`}>
            {isMounted && lang === "bn"
              ? "এই প্রোডাক্টটি পাওয়া যায়নি বা সরিয়ে ফেলা হয়েছে।"
              : "This product could not be found or is no longer available."}
          </p>
          <Link
            href="/"
            className={`inline-flex items-center gap-2 text-sm font-extrabold px-5 py-2.5 rounded-xl ${t.cta}`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {isMounted && lang === "bn"
                ? `${BRAND_NAME} স্টোরে ফিরুন`
                : `Back to ${BRAND_NAME} Store`}
            </span>
          </Link>
        </div>
      </div>
    );
  }

  const discountPct =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : null;

  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div
      suppressHydrationWarning
      data-theme={isMounted ? themeMode : "night"}
      className={`min-h-screen pb-16 ${t.pageBg}`}
    >
      <header
        suppressHydrationWarning
        className={`sticky top-0 z-30 ${t.headerBg}`}
      >
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to store"
              className={`p-2 -ml-2 rounded-lg transition ${
                isLight
                  ? "hover:bg-zinc-100 text-zinc-700"
                  : "hover:bg-zinc-900 text-zinc-300"
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Link href="/" className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt={BRAND_NAME}
                className="h-7 w-7 rounded-lg object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <span
                className={`text-base font-black tracking-wider ${t.titleText}`}
              >
                {BRAND_NAME}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${t.pillBtn}`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{isMounted && lang === "bn" ? "কপি হয়েছে" : "Copied"}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isMounted && lang === "bn" ? "শেয়ার" : "Share"}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={toggleLanguage}
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                isLight
                  ? "text-zinc-700 hover:bg-zinc-100"
                  : "text-zinc-300 hover:bg-zinc-900"
              }`}
            >
              <span suppressHydrationWarning>
                {isMounted && lang === "bn" ? "EN" : "বাংলা"}
              </span>
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={toggleThemeMode}
              aria-label="Toggle Theme"
              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
                isLight
                  ? "text-zinc-700 hover:bg-zinc-100"
                  : "text-zinc-300 hover:bg-zinc-900"
              }`}
            >
              {isLight ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/?cart=open#cart"
              className={`h-8 px-3 rounded-lg inline-flex items-center gap-1.5 text-xs font-bold transition ${t.cta}`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span suppressHydrationWarning>
                {isMounted && lang === "bn" ? "কার্ট" : "Cart"}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-10">
        <div
          suppressHydrationWarning
          className={`rounded-3xl p-5 sm:p-8 grid lg:grid-cols-12 gap-8 ${t.surface}`}
        >
          <div className="lg:col-span-6 space-y-3">
            <div
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              onMouseMove={handleMouseMove}
              onClick={() => setIsZoomed((z) => !z)}
              className={`aspect-square rounded-2xl overflow-hidden cursor-zoom-in relative p-3 flex items-center justify-center ${t.surfaceAlt}`}
            >
              <img
                key={`${product.id}-${activeImgIdx}-${displayedMainImage}`}
                src={displayedMainImage}
                alt={product.name}
                style={{
                  transformOrigin: zoomOrigin,
                  transform: isZoomed ? "scale(1.65)" : "scale(1)",
                }}
                className="w-full h-full object-contain transition-transform duration-200"
              />
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {product.images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 p-1 flex items-center justify-center cursor-pointer ${
                      t.surfaceAlt
                    } ${
                      activeImgIdx === idx
                        ? isLight
                          ? "border-zinc-950"
                          : "border-white"
                        : "border-zinc-700 opacity-70"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                suppressHydrationWarning
                className={`text-xs font-bold px-3 py-1 rounded-full ${t.chipActive}`}
              >
                {catLabelText(product.subCategory)}
              </span>
              {product.badge && (
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${t.surfaceAlt} ${t.bodyText}`}
                >
                  {product.badge}
                </span>
              )}
              {discountPct && (
                <span className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                  -{discountPct}% OFF
                </span>
              )}
              <span
                suppressHydrationWarning
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  product.stock <= 0
                    ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                    : isLowStock
                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                    : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                }`}
              >
                {product.stock <= 0
                  ? isMounted && lang === "bn"
                    ? "স্টক শেষ"
                    : "Out of Stock"
                  : isLowStock
                  ? isMounted && lang === "bn"
                    ? `সীমিত স্টক: ${product.stock} পিস বাকি`
                    : `Low Stock: Only ${product.stock} left`
                  : isMounted && lang === "bn"
                  ? `স্টক: ${product.stock}`
                  : `Stock Quantity: ${product.stock}`}
              </span>
            </div>

            <h1 className={`text-2xl sm:text-3xl font-black ${t.titleText}`}>
              {product.name}
            </h1>

            <div className="flex items-center gap-3">
              <span className={`text-2xl font-black ${t.titleText}`}>
                ৳{product.price}
              </span>
              {product.oldPrice && product.oldPrice > product.price && (
                <>
                  <span className={`text-sm line-through ${t.mutedText}`}>
                    ৳{product.oldPrice}
                  </span>
                  <span className="text-xs font-bold text-emerald-500">
                    {isMounted && lang === "bn"
                      ? `৳${product.oldPrice - product.price} সাশ্রয়`
                      : `Save ৳${product.oldPrice - product.price}`}
                  </span>
                </>
              )}
              {avgRating && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ml-auto ${t.bodyText}`}
                >
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {avgRating} ({reviews.length})
                </span>
              )}
            </div>

            {product.description && (
              <div className={`rounded-2xl p-4 space-y-2 ${t.surfaceAlt}`}>
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${t.mutedText}`}
                >
                  {isMounted && lang === "bn"
                    ? "প্রোডাক্ট বিবরণ ও বৈশিষ্ট্য"
                    : "Overview & Highlights"}
                </p>
                <p
                  className={`text-sm leading-relaxed whitespace-pre-line ${t.bodyText}`}
                >
                  {product.description}
                </p>
              </div>
            )}

            {product.specs && (
              <div className={`rounded-2xl px-4 py-3 text-xs ${t.surfaceAlt}`}>
                <span className={`font-bold ${t.titleText}`}>
                  {isMounted && lang === "bn"
                    ? "স্পেসিফিকেশন / বিস্তারিত: "
                    : "Specifications: "}
                </span>
                <span className={t.bodyText}>{product.specs}</span>
              </div>
            )}

            {product.sizes && product.sizes.length > 0 && (
              <div
                className={`space-y-2 rounded-2xl p-3 transition ${
                  sizeError
                    ? "border border-rose-500 bg-rose-500/10"
                    : "border border-transparent"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold block ${t.bodyText}`}>
                    {isMounted && lang === "bn"
                      ? "সাইজ নির্বাচন করুন: *"
                      : "Select Size: *"}
                  </span>
                  {selectedSize && (
                    <span className="text-[11px] font-bold text-emerald-500">
                      {selectedSize}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setSelectedSize(sz);
                        setSizeError(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                        selectedSize === sz ? t.chipActive : t.chipIdle
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>

                {sizeError && (
                  <p className="text-xs font-semibold text-rose-500">
                    {isMounted && lang === "bn"
                      ? "অর্ডার করার আগে একটি সাইজ সিলেক্ট করুন।"
                      : "Please select a size before continuing."}
                  </p>
                )}
              </div>
            )}

            {product.colors && product.colors.length > 0 && (
              <div className="space-y-1.5">
                <span className={`text-xs font-bold block ${t.bodyText}`}>
                  {isMounted && lang === "bn"
                    ? "কালার নির্বাচন করুন:"
                    : "Available Colors:"}
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => handleSelectColor(col)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        selectedColor === col ? t.chipActive : t.chipIdle
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div
                suppressHydrationWarning
                className={`flex items-center rounded-xl shrink-0 ${t.surfaceAlt}`}
              >
                <button
                  type="button"
                  disabled={product.stock <= 0 || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-40"
                >
                  -
                </button>
                <span className="px-3 text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  disabled={product.stock <= 0 || quantity >= product.stock}
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  className="px-3 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-40"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddCurrentToCart}
                className={`flex-1 min-w-[140px] whitespace-nowrap disabled:opacity-45 inline-flex items-center justify-center gap-2 text-sm font-extrabold py-3 px-5 rounded-xl shadow-xs transition cursor-pointer ${t.pillBtn}`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span suppressHydrationWarning>
                  {addedNotice
                    ? isMounted && lang === "bn"
                      ? "কার্টে যোগ হয়েছে!"
                      : "Added to Cart!"
                    : isMounted && lang === "bn"
                    ? "কার্টে যোগ করুন"
                    : "Add to Cart"}
                </span>
              </button>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
                className={`flex-1 min-w-[140px] whitespace-nowrap disabled:opacity-45 inline-flex items-center justify-center gap-2 text-sm font-extrabold py-3 px-5 rounded-xl shadow-xs transition cursor-pointer ${t.cta}`}
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span suppressHydrationWarning>
                  {isMounted && lang === "bn" ? "এখনই কিনুন" : "Buy Now"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {bundleItems.length > 1 && (
          <div
            suppressHydrationWarning
            className={`rounded-3xl p-6 space-y-4 ${t.surface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={`text-lg font-bold ${t.titleText}`}>
                {isMounted && lang === "bn"
                  ? "একসাথে বেশি কেনা হয়"
                  : "Frequently Bought Together"}
              </h2>
              <div className="flex items-center gap-3 text-xs">
                <span className={`font-bold ${t.bodyText}`}>
                  {isMounted && lang === "bn"
                    ? `বান্ডেল মোট: ৳${bundleTotals.totalNow}`
                    : `Bundle Total: ৳${bundleTotals.totalNow}`}
                </span>
                {bundleTotals.savings > 0 && (
                  <span className="font-bold text-emerald-500">
                    {isMounted && lang === "bn"
                      ? `৳${bundleTotals.savings} সাশ্রয়`
                      : `Save ৳${bundleTotals.savings}`}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {bundleItems.map((item, i) => (
                <React.Fragment key={`${item.id}-${i}`}>
                  {i > 0 && <Plus className={`w-4 h-4 ${t.mutedText}`} />}
                  <Link
                    href={`/products/${item.id}`}
                    className={`flex items-center gap-3 p-3 rounded-2xl transition hover:opacity-90 ${t.surfaceAlt}`}
                  >
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-contain p-1"
                    />
                    <div>
                      <p className={`text-xs font-bold ${t.titleText}`}>
                        {item.name}
                      </p>
                      <p className={`text-xs font-extrabold ${t.bodyText}`}>
                        ৳{item.price}
                      </p>
                    </div>
                  </Link>
                </React.Fragment>
              ))}
              <button
                type="button"
                onClick={handleAddBundleToCart}
                className={`ml-auto inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-3 rounded-xl cursor-pointer ${t.cta}`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span suppressHydrationWarning>
                  {isMounted && lang === "bn"
                    ? "বান্ডেল কার্টে নিন"
                    : "Add Bundle to Cart"}
                </span>
              </button>
            </div>
          </div>
        )}

        <div
          suppressHydrationWarning
          className={`rounded-3xl p-6 space-y-6 ${t.surface}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/30 pb-4">
            <div>
              <h2 className={`text-lg font-bold ${t.titleText}`}>
                {isMounted && lang === "bn"
                  ? `কাস্টমার রিভিউ (${reviews.length})`
                  : `Customer Reviews (${reviews.length})`}
              </h2>
              <p className={`text-xs mt-0.5 ${t.mutedText}`}>
                {isMounted && lang === "bn"
                  ? `${product.name} সম্পর্কে ক্রেতাদের মতামত`
                  : `Reviews for ${product.name}`}
              </p>
            </div>

            {reviews.length > 0 && (
              <div
                className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl ${t.surfaceAlt}`}
              >
                <span className={`text-2xl font-black ${t.titleText}`}>
                  {avgRating}
                </span>
                <div className="text-xs">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((starNum) => (
                      <Star
                        key={starNum}
                        className={`w-3.5 h-3.5 ${
                          Number(avgRating) >= starNum
                            ? "fill-amber-400 text-amber-400"
                            : "text-zinc-500"
                        }`}
                      />
                    ))}
                  </div>
                  <span className={t.mutedText}>
                    {isMounted && lang === "bn"
                      ? `${reviews.length}টি রিভিউ`
                      : `${reviews.length} reviews`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {reviews.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[5, 4, 3, 2, 1].map((star) => (
                  <div
                    key={star}
                    className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between ${t.surfaceAlt}`}
                  >
                    <span className="font-bold text-amber-400">{star} ★</span>
                    <span className={t.mutedText}>
                      {ratingBreakdown[star] || 0}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      key: "all",
                      label:
                        isMounted && lang === "bn"
                          ? `সব (${reviews.length})`
                          : `All (${reviews.length})`,
                    },
                    {
                      key: "photo",
                      label:
                        isMounted && lang === "bn" ? "ছবিসহ" : "With Photo",
                    },
                    {
                      key: "5star",
                      label: "5 ★",
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setReviewFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      reviewFilter === tab.key ? t.chipActive : t.chipIdle
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </>
          )}

          <form onSubmit={handleReviewSubmit} className="space-y-3">
            <div className="grid sm:grid-cols-12 gap-2.5 items-center">
              <input
                type="text"
                required
                placeholder={
                  isMounted && lang === "bn" ? "আপনার নাম *" : "Your name *"
                }
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className={`sm:col-span-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm outline-none ${t.input}`}
              />

              <div
                className={`sm:col-span-2 rounded-xl px-2.5 py-2 flex items-center justify-center gap-1 ${t.input}`}
                role="group"
                aria-label="Rating"
              >
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRevRating(starVal)}
                    aria-label={`${starVal} star`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        revRating >= starVal
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-500"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                placeholder={
                  isMounted && lang === "bn"
                    ? "প্রোডাক্ট নিয়ে আপনার মতামত লিখুন... *"
                    : "Write your review about this product... *"
                }
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className={`sm:col-span-5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm outline-none ${t.input}`}
              />

              <button
                type="submit"
                disabled={uploadingPhoto || submittingReview}
                className={`sm:col-span-2 disabled:opacity-50 text-xs sm:text-sm font-extrabold py-2.5 px-4 rounded-xl cursor-pointer ${t.cta}`}
              >
                {uploadingPhoto
                  ? isMounted && lang === "bn"
                    ? "আপলোড হচ্ছে..."
                    : "Uploading..."
                  : submittingReview
                  ? isMounted && lang === "bn"
                    ? "জমা হচ্ছে..."
                    : "Posting..."
                  : isMounted && lang === "bn"
                  ? "রিভিউ দিন"
                  : "Post Review"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label
                className={`inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer ${t.pillBtn}`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span suppressHydrationWarning>
                  {uploadingPhoto
                    ? isMounted && lang === "bn"
                      ? "ছবি আপলোড হচ্ছে..."
                      : "Uploading photo..."
                    : revPhoto
                    ? isMounted && lang === "bn"
                      ? "ছবি যুক্ত হয়েছে"
                      : "Photo Attached"
                    : isMounted && lang === "bn"
                    ? "ছবি যোগ করুন"
                    : "Add Photo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              {revPhoto && (
                <div
                  className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl text-xs ${t.surfaceAlt}`}
                >
                  <img
                    src={revPhoto}
                    alt="Preview"
                    className="w-8 h-8 rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setRevPhoto("")}
                    className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                  >
                    {isMounted && lang === "bn" ? "সরান" : "Remove"}
                  </button>
                </div>
              )}

              {reviewNotice && (
                <span className="text-xs text-emerald-500 font-semibold">
                  {reviewNotice}
                </span>
              )}
              {reviewError && (
                <span className="text-xs text-rose-500 font-semibold">
                  {reviewError}
                </span>
              )}
            </div>
          </form>

          {filteredReviews.length === 0 ? (
            <div
              className={`rounded-2xl p-6 text-center space-y-1 ${t.surfaceAlt}`}
            >
              <p className={`text-sm font-bold ${t.titleText}`}>
                {isMounted && lang === "bn"
                  ? "এই ফিল্টারে কোনো রিভিউ নেই"
                  : "No reviews in this view yet"}
              </p>
              <p className={`text-xs ${t.mutedText}`}>
                {isMounted && lang === "bn"
                  ? "প্রোডাক্টটি নিয়ে থাকলে আপনার অভিজ্ঞতা শেয়ার করুন।"
                  : "Bought this item? Share your feedback above."}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredReviews.map((r) => (
                <div
                  key={r.id}
                  suppressHydrationWarning
                  className={`p-4 rounded-2xl flex flex-col justify-between gap-3 ${t.surfaceAlt}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-extrabold ${t.titleText}`}>
                        {r.name}
                      </span>
                      <span className="text-xs font-bold text-amber-400 shrink-0">
                        {"★".repeat(r.rating)}
                        <span className="text-zinc-500">
                          {"★".repeat(Math.max(0, 5 - r.rating))}
                        </span>
                      </span>
                    </div>
                    <p className={`text-xs leading-relaxed ${t.bodyText}`}>
                      {r.comment}
                    </p>
                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      <span className="text-emerald-500 font-semibold">
                        {isMounted && lang === "bn"
                          ? "ক্রেতা রিভিউ"
                          : "Customer Review"}
                      </span>
                      {r.createdAt && (
                        <span className={t.mutedText}>
                          {new Date(r.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {r.photo && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImg({
                          src: r.photo!,
                          caption: `${r.name} • ${r.rating} ★`,
                        })
                      }
                      className={`group relative w-full h-40 rounded-xl overflow-hidden border p-2 flex items-center justify-center cursor-pointer ${
                        isLight
                          ? "border-zinc-300 bg-zinc-200/60"
                          : "border-zinc-700/40 bg-zinc-950/40"
                      }`}
                    >
                      <img
                        src={r.photo}
                        alt={r.name}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute bottom-2 right-2 bg-black/75 text-white text-[10px] font-bold px-2 py-1 rounded-full inline-flex items-center gap-1 opacity-90">
                        <ZoomIn className="w-3 h-3" />
                        {isMounted && lang === "bn" ? "বড় দেখুন" : "View"}
                      </span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {relatedProducts.length > 0 && (
          <div
            suppressHydrationWarning
            className={`rounded-3xl p-6 space-y-4 ${t.surface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${t.titleText}`} />
                <h2 className={`text-lg font-bold ${t.titleText}`}>
                  {isMounted && lang === "bn"
                    ? "আরও পছন্দের প্রোডাক্ট"
                    : "More You Might Like"}
                </h2>
              </div>
              <Link
                href="/"
                className={`text-xs font-bold underline ${t.mutedText}`}
              >
                {isMounted && lang === "bn" ? "সব দেখুন" : "View All"}
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {relatedProducts.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/products/${rel.id}`}
                  className={`group rounded-2xl p-3 flex flex-col justify-between gap-2.5 transition hover:opacity-95 ${t.surfaceAlt}`}
                >
                  <div className="aspect-square rounded-xl overflow-hidden p-2 flex items-center justify-center">
                    <img
                      src={rel.images[0]}
                      alt={rel.name}
                      className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className={`text-xs font-bold line-clamp-1 ${t.titleText}`}>
                      {rel.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-black ${t.titleText}`}>
                        ৳{rel.price}
                      </span>
                      {rel.oldPrice && rel.oldPrice > rel.price && (
                        <span
                          className={`text-[11px] line-through ${t.mutedText}`}
                        >
                          ৳{rel.oldPrice}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-3xl bg-zinc-950 border border-zinc-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between text-xs font-bold text-zinc-300 px-1">
              <span>{lightboxImg.caption}</span>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[75vh] flex items-center justify-center overflow-hidden rounded-2xl bg-zinc-900 p-3">
              <img
                src={lightboxImg.src}
                alt={lightboxImg.caption}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] p-6 max-w-6xl mx-auto">
          <div className="h-96 rounded-3xl bg-zinc-800 animate-pulse" />
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}