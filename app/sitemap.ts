import type { MetadataRoute } from "next";
import mongoose from "mongoose";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://maveron-store.vercel.app"
).replace(/\/+$/, "");

interface SitemapProduct {
  _id?: unknown;
  slug?: string;
  title?: string;
  updatedAt?: Date | string;
  createdAt?: Date | string;
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function getProductsForSitemap(): Promise<SitemapProduct[]> {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) return [];

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }

    const db = mongoose.connection.db;
    if (!db) return [];

    // আপনার কালেকশনে draft/hidden ফিল্ড থাকলে এখানে ফিল্টার যোগ করতে পারেন
    const products = await db
      .collection("products")
      .find(
        {},
        {
          projection: {
            _id: 1,
            slug: 1,
            title: 1,
            updatedAt: 1,
            createdAt: 1,
          },
        }
      )
      .toArray();

    return products as SitemapProduct[];
  } catch (error) {
    console.error("Sitemap product fetch error:", error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "daily",
      priority: 1.0,
    },
  ];

  const products = await getProductsForSitemap();

  const productRoutes: MetadataRoute.Sitemap = products
    .map((item) => {
      const id = item._id ? String(item._id) : "";
      if (!id) return null;

      // slug থাকলে slug, না থাকলে title থেকে slug বানিয়ে শেষে short id জুড়ে দেওয়া যায়
      // সতর্কতা: `/product/[id]` রাউট যদি শুধু ObjectId দিয়ে কাজ করে, তবে `/product/${id}`-ই রাখুন
      const cleanSlug = item.slug
        ? toSlug(item.slug)
        : item.title
          ? `${toSlug(item.title)}-${id.slice(-6)}`
          : id;

      const routeSegment = item.slug || item.title ? cleanSlug : id;

      const rawDate = item.updatedAt || item.createdAt;
      const parsedDate = rawDate ? new Date(rawDate) : undefined;
      const validDate =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate
          : undefined;

      return {
        url: `${SITE_URL}/product/${encodeURIComponent(routeSegment)}`,
        ...(validDate ? { lastModified: validDate } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return [...staticRoutes, ...productRoutes];
}