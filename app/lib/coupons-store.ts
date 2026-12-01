// lib/coupons-store.ts
export interface Coupon {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrder?: number;
  maxCap?: number;
  usageLimit?: number;
  usedCount?: number;
  expiryDate?: string;
  status: "active" | "inactive";
}
