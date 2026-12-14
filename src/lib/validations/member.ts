// Shared by the client forms and the server actions.
import { z } from "zod";

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(100, "Name is too long"),
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, { path: ["confirm"], message: "Passwords do not match" });

export type InviteInput = z.infer<typeof inviteSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
