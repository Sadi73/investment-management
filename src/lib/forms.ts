// Client-side form schemas (react-hook-form + zod). The server re-validates everything.
import { z } from "zod";

const moneyStr = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 1200 or 1200.50")
  .refine((v) => Number(v) > 0, "Must be greater than 0");

const wholeStr = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^[1-9]\d*$/, `${label} must be a whole number of 1 or more`);

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const email = z.string().trim().toLowerCase().email("Enter a valid email address");

export const loginForm = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const registerForm = z
  .object({
    name: z.string().trim().min(2, "Enter your full name"),
    password: z.string().min(8, "Use at least 8 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const inviteForm = z.object({ email });

export const batchForm = z.object({
  name: z.string().trim().min(2, "Give the batch a name"),
  startDate: dateStr,
  members: z.array(
    z.object({
      userId: z.string(),
      units: z.string().refine((v) => v === "" || /^[1-9]\d*$/.test(v.trim()), "Whole number ≥ 1"),
    }),
  ),
});

export const addMemberForm = z.object({
  userId: z.string().min(1, "Select a member"),
  units: wholeStr("Units"),
});

export const unitsForm = z.object({ units: wholeStr("Units") });

export const purchaseForm = z.object({
  purchaseDate: dateStr,
  itemName: z.string().trim().min(1, "Item name is required"),
  unitPrice: moneyStr,
  quantity: wholeStr("Quantity"),
});

export const saleForm = (needsPurchase: boolean) =>
  z.object({
    purchaseId: needsPurchase ? z.string().min(1, "Select a purchase to sell") : z.string(),
    sellingDate: dateStr,
    unitPrice: moneyStr,
  });
