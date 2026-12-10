import mongoose, { Schema, Types, models, model } from "mongoose";

// Money fields are INTEGER PAISA. Dates are real Dates.

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "member"], required: true },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  { timestamps: true },
);

const invitationSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const batchSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ["active", "completed"], default: "active" },
  },
  { timestamps: true },
);

const batchMemberSchema = new Schema(
  {
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    unitCount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    contributionAmount: { type: Number, required: true },
  },
  { timestamps: true },
);
batchMemberSchema.index({ batchId: 1, userId: 1 }, { unique: true });

const purchaseSchema = new Schema(
  {
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    itemName: { type: String, required: true, trim: true },
    purchaseDate: { type: Date, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    purchaseAmount: { type: Number, required: true },
    commissionRate: { type: Number, required: true },
    commissionAmount: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

const saleSchema = new Schema(
  {
    // unique => at most one sale per purchase (enforced by the database)
    purchaseId: { type: Schema.Types.ObjectId, ref: "Purchase", required: true, unique: true },
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    sellingDate: { type: Date, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true },
    sellingAmount: { type: Number, required: true },
    commissionRate: { type: Number, required: true },
    commissionAmount: { type: Number, required: true },
    netRevenue: { type: Number, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export const User = models.User ?? model("User", userSchema);
export const Invitation = models.Invitation ?? model("Invitation", invitationSchema);
export const Batch = models.Batch ?? model("Batch", batchSchema);
export const BatchMember = models.BatchMember ?? model("BatchMember", batchMemberSchema);
export const Purchase = models.Purchase ?? model("Purchase", purchaseSchema);
export const Sale = models.Sale ?? model("Sale", saleSchema);

export type { Types };
export { mongoose };
