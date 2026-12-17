import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const tradeSchema = new Schema(
  {
    batch: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    type: { type: String, enum: ["buy", "sell"], required: true },
    lot: { type: Schema.Types.ObjectId, ref: "Trade", default: null }, // sell: the buy it sells from
    stock: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0.01 }, // per share
    chargeType: { type: String, enum: ["percent", "fixed"], default: "percent" }, // commission: % of price × quantity, or a fixed amount
    chargeValue: { type: Number, default: 0, min: 0 },
    date: { type: Date, required: true },
    note: { type: String, trim: true, default: "" },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

type Trade = InferSchemaType<typeof tradeSchema>;

// In dev, hot reload keeps the first model it built. Rebuild it when the schema has grown (e.g. the `lot` or `chargeValue` field).
if (mongoose.models.Trade && !mongoose.models.Trade.schema.path("chargeValue")) mongoose.deleteModel("Trade");

export const Trade = (mongoose.models.Trade as Model<Trade>) ?? mongoose.model("Trade", tradeSchema);
