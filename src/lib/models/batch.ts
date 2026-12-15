import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const batchSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["individual", "fund"], required: true },
    unitAmount: { type: Number, default: null }, // fund only: amount of one unit per month
    status: { type: String, enum: ["active", "closed"], default: "active" },
    startDate: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

type Batch = InferSchemaType<typeof batchSchema>;

export const Batch = (mongoose.models.Batch as Model<Batch>) ?? mongoose.model("Batch", batchSchema);
