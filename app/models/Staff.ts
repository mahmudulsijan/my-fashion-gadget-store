// app/models/Staff.ts
import mongoose, { Schema, Document } from "mongoose";
import { ADMIN_SECTIONS, AdminSection } from "@/app/lib/libpermissions";

export interface IStaff extends Document {
  email: string;
  role: string;
  isActive: boolean;
  allowedSections: AdminSection[];
}

const StaffSchema = new Schema<IStaff>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: { type: String, default: "Order Executive" },
    isActive: { type: Boolean, default: true },
    allowedSections: {
      type: [String],
      enum: ADMIN_SECTIONS,
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.models.Staff ||
  mongoose.model<IStaff>("Staff", StaffSchema);