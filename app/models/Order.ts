import mongoose, { Schema, model, models } from "mongoose";

const OrderSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, index: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    district: { type: String, trim: true },
    paymentMethod: { type: String, trim: true },
    paymentType: {
      type: String,
      enum: ["partial_cod", "full_cod", "full_online"],
      default: "partial_cod",
    },
    items: [
      {
        productId: String,
        name: String,
        price: Number,
        quantity: Number,
        size: String,
        color: String,
        image: String,
      },
    ],
    subtotalAmount: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    advancePaidAmount: { type: Number, default: 0 },
    codDueAmount: { type: Number, default: 0 },
    advancePaymentStatus: {
      type: String,
      enum: ["pending_verification", "paid", "verified"],
      default: "pending_verification",
    },
    advanceSenderNumber: { type: String, trim: true },
    advanceTrxId: { type: String, trim: true },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled", "Returned"],
      default: "Pending",
    },
    stockDeducted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Order = models.Order || model("Order", OrderSchema);