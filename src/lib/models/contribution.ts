import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const contributionSchema = new Schema(
  {
    batch: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, required: true },
    note: { type: String, trim: true, default: "" },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

type Contribution = InferSchemaType<typeof contributionSchema>;

export const Contribution =
  (mongoose.models.Contribution as Model<Contribution>) ?? mongoose.model("Contribution", contributionSchema);
