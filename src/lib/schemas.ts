import { z } from "zod";
import { toPaisa } from "./money";

export const email = z.string().trim().toLowerCase().email("Valid email required");

export const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password too long");

export const money = z
  .union([z.string(), z.number()])
  .transform((v, ctx) => {
    const p = toPaisa(v);
    if (p === null || p <= 0) {
      ctx.addIssue({ code: "custom", message: "Enter a positive amount (max 2 decimals)" });
      return z.NEVER;
    }
    return p;
  });

export const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .transform((s, ctx) => {
    const d = new Date(`${s}T00:00:00.000Z`);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Invalid date" });
      return z.NEVER;
    }
    return d;
  });

export const units = z
  .number({ error: "Units must be a number" })
  .int("Units must be a whole number")
  .positive("Units must be positive");

export const loginSchema = z.object({ email, password: z.string().min(1, "Password required") });
export const registerSchema = z.object({
  token: z.string().min(10),
  name: z.string().trim().min(1, "Name required").max(100),
  password,
});
export const inviteSchema = z.object({ email });
export const batchCreateSchema = z.object({
  name: z.string().trim().min(1, "Batch name required").max(100),
  startDate: dateStr,
  members: z
    .array(z.object({ userId: z.string(), unitCount: units }))
    .default([]),
});
export const batchPatchSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  status: z.enum(["active", "completed"]).optional(),
});
export const memberAddSchema = z.object({ userId: z.string(), unitCount: units });
export const memberPatchSchema = z.object({ unitCount: units });
export const purchaseSchema = z.object({
  purchaseDate: dateStr,
  itemName: z.string().trim().min(1, "Item name required").max(200),
  unitPrice: money,
  quantity: z.number({ error: "Quantity must be a number" }).int("Quantity must be whole").positive(),
});
export const saleCreateSchema = z.object({
  purchaseId: z.string(),
  sellingDate: dateStr,
  unitPrice: money,
});
export const salePatchSchema = z.object({ sellingDate: dateStr, unitPrice: money });
