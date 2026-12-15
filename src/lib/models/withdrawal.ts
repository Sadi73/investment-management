import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const withdrawalSchema = new Schema(
  {
    batch: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0.01 },
    units: { type: Number, default: 0, min: 0 }, // fund: units taken away from the member by this withdrawal
    date: { type: Date, required: true },
    note: { type: String, trim: true, default: "" },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

type Withdrawal = InferSchemaType<typeof withdrawalSchema>;

export const Withdrawal =
  (mongoose.models.Withdrawal as Model<Withdrawal>) ?? mongoose.model("Withdrawal", withdrawalSchema);
