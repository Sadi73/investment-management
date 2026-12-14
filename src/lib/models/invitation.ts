import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const invitationSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    tokenHash: { type: String, required: true, unique: true }, // the raw token is never stored
    invitedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

type Invitation = InferSchemaType<typeof invitationSchema>;

export const Invitation =
  (mongoose.models.Invitation as Model<Invitation>) ?? mongoose.model("Invitation", invitationSchema);
