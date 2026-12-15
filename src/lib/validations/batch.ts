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
    }
  });

export const batchMemberSchema = z.object({
  userId: z.string().min(1, "Choose a member"),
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
export const withdrawalSchema = contributionSchema;
export type WithdrawalInput = ContributionInput;
