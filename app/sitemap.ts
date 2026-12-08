import type { MetadataRoute } from "next";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://maveron-store.vercel.app"
).replace(/\/+$/, "");

interface SitemapProduct {
  _id?: unknown;
  updatedAt?: Date | string;
  createdAt?: Date | string;
}

async function getProductsForSitemap(): Promise<SitemapProduct[]> {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.warn("Sitemap warning: MONGODB_URI is not set");
      return [];
    }

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
    }

    const db = mongoose.connection.db;
    if (!db) return [];

    // আপনার কালেকশনে hidden/draft বা active ফিল্ড থাকলে প্রয়োজন অনুযায়ী কোয়েরি ফিল্টার যুক্ত করুন
    const products = await db
      .collection("products")
      .find(
        {},
        {
          projection: {
            _id: 1,
            updatedAt: 1,
            createdAt: 1,
          },
        }
      )
      .maxTimeMS(5000)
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

      const rawDate = item.updatedAt || item.createdAt;
      const parsedDate = rawDate ? new Date(rawDate) : undefined;
      const validDate =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate
          : undefined;

      return {
        url: `${SITE_URL}/product/${encodeURIComponent(id)}`,
        ...(validDate ? { lastModified: validDate } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return [...staticRoutes, ...productRoutes];
}