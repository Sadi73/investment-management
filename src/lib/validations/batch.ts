// Shared by the client forms and the server actions.
import { z } from "zod";

const money = (label: string) =>
  z
    .number({ error: `Enter ${label}` })
    .positive(`${label[0].toUpperCase()}${label.slice(1)} must be more than 0`)
    .max(1_000_000_000, "That amount is too large")
    .refine((n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6, "Use at most 2 decimals");

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

export const batchSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a batch name").max(100, "Name is too long"),
    type: z.enum(["individual", "fund"]),
    unitAmount: z.number().nullable(),
    startDate: dateString,
  })
  .superRefine((value, ctx) => {
    if (value.type === "fund" && !(value.unitAmount && value.unitAmount > 0)) {
      ctx.addIssue({ code: "custom", path: ["unitAmount"], message: "Enter the amount of one unit" });
    } else if (value.type === "fund") {
      // Deposits are matched to whole units in cents, so a unit below 1 taka or with 3 decimals would break that.
      const unit = value.unitAmount as number;
      if (unit < 1 || unit > 1_000_000_000 || Math.abs(Math.round(unit * 100) - unit * 100) > 1e-6) {
        ctx.addIssue({ code: "custom", path: ["unitAmount"], message: "Use an amount of at least 1, with at most 2 decimals" });
      }
    }
  });

export const batchMemberSchema = z.object({
  userIds: z.array(z.string().min(1, "Choose a member")).min(1, "Choose a member").max(500),
  units: z.number({ error: "Enter units" }).int("Units must be a whole number").min(1, "At least 1 unit").max(1000),
});

export const contributionSchema = z.object({
  userId: z.string().min(1, "Choose a member"),
  amount: money("an amount"),
  date: dateString,
  note: z.string().trim().max(200, "Note is too long").optional(),
});

export type BatchInput = z.infer<typeof batchSchema>;
export type BatchMemberInput = z.infer<typeof batchMemberSchema>;
export type ContributionInput = z.infer<typeof contributionSchema>;

// A withdrawal has the same fields as a deposit: member, amount, date, note.
export type WithdrawalInput = ContributionInput;

export const tradeSchema = z.object({
  type: z.enum(["buy", "sell"]),
  stock: z.string().trim().max(50, "Stock name is too long"),
  lotId: z.string().optional(), // sell: which buy to sell from
  quantity: z
    .number({ error: "Enter the quantity" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(100_000_000, "That quantity is too large"),
  price: money("a price"),
  chargeType: z.enum(["percent", "fixed"]),
  chargeValue: z
    .number({ error: "Enter the commission, or 0" })
    .min(0, "Commission cannot be negative")
    .max(1_000_000_000, "That amount is too large")
    .refine((n) => Math.abs(Math.round(n * 10_000) - n * 10_000) < 1e-6, "Use at most 4 decimals"),
  date: dateString,
  note: z.string().trim().max(200, "Note is too long").optional(),
}).superRefine((value, ctx) => {
  if (value.type === "buy" && !value.stock) ctx.addIssue({ code: "custom", path: ["stock"], message: "Enter the stock name" });
  if (value.chargeType === "percent" && value.chargeValue > 100) {
    ctx.addIssue({ code: "custom", path: ["chargeValue"], message: "Commission cannot be more than 100%" });
  }
  if (value.chargeType === "fixed" && Math.abs(Math.round(value.chargeValue * 100) - value.chargeValue * 100) > 1e-6) {
    ctx.addIssue({ code: "custom", path: ["chargeValue"], message: "Use at most 2 decimals for a fixed amount" });
  }
  if (value.type === "sell" && !value.lotId) ctx.addIssue({ code: "custom", path: ["lotId"], message: "Choose what to sell" });
});

export type TradeInput = z.infer<typeof tradeSchema>;
