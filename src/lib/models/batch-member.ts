import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const batchMemberSchema = new Schema(
  {
    batch: { type: Schema.Types.ObjectId, ref: "Batch", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    units: { type: Number, default: 1, min: 0 }, // share of the batch; one person can hold several units
  },
  { timestamps: true },
);

batchMemberSchema.index({ batch: 1, user: 1 }, { unique: true });
batchMemberSchema.index({ user: 1 });

type BatchMember = InferSchemaType<typeof batchMemberSchema>;

export const BatchMember =
  (mongoose.models.BatchMember as Model<BatchMember>) ?? mongoose.model("BatchMember", batchMemberSchema);
