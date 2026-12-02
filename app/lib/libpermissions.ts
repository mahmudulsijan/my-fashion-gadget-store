// lib/permissions.ts
export const ADMIN_SECTIONS = [
  "dashboard",
  "sales",
  "orders",
  "courier",
  "products",
  "coupons",
  "customers",
  "users_activity",
  "subscribers",
  "reviews",
  "staffs",
  "timeline",
  "settings",
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number];