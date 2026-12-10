import mongoose, { Schema, Document, Model } from "mongoose";

export type StockMovementType =
  | "PURCHASE_IN"
  | "ORDER_DELIVERED"
  | "RETURN_IN"
  | "DAMAGE_OUT"
  | "ADJUSTMENT";

export interface IStockLedger extends Document {
  productId: mongoose.Types.ObjectId;
  productName: string;
  sku?: string;
  variant?: string;
  type: StockMovementType;
  quantityChange: number;
  balanceAfter: number;
  unitCost: number;
  totalCost: number;
  reference?: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const StockLedgerSchema = new Schema<IStockLedger>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    productName: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: "" },
    variant: { type: String, trim: true, default: "" },
    type: {
      type: String,
      enum: [
        "PURCHASE_IN",
        "ORDER_DELIVERED",
        "RETURN_IN",
        "DAMAGE_OUT",
        "ADJUSTMENT",
      ],
      required: true,
      index: true,
    },
    quantityChange: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    unitCost: { type: Number, required: true, min: 0, default: 0 },
    totalCost: { type: Number, required: true, min: 0, default: 0 },
    reference: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

const StockLedger: Model<IStockLedger> =
  (mongoose.models.StockLedger as Model<IStockLedger>) ||
  mongoose.model<IStockLedger>("StockLedger", StockLedgerSchema);

export default StockLedger;