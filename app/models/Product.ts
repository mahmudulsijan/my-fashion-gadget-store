import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProduct extends Document {
  name: string;
  category: string;
  subCategory?: string;
  price: number;
  oldPrice?: number;
  buyingPrice: number;
  sku: string;
  lowStockThreshold: number;
  image: string;
  images: string[];
  badge?: string;
  sizes: string[];
  colors: string[];
  specs?: string;
  description: string;
  stock: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    subCategory: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, min: 0 },
    buyingPrice: { type: Number, default: 0, min: 0 },
    sku: { type: String, trim: true, default: "" },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    image: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    badge: { type: String, trim: true },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    specs: { type: String, trim: true },
    description: { type: String, default: "" },
    stock: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ category: 1, createdAt: -1 });

const Product: Model<IProduct> =
  (mongoose.models.Product as Model<IProduct>) ||
  mongoose.model<IProduct>("Product", ProductSchema);

export default Product;