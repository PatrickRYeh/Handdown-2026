import { z } from "zod";

const berkeleyEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."))
  .refine((value) => value.endsWith("@berkeley.edu"), "Handdown is for UC Berkeley students. Use your @berkeley.edu email.");

export const signInSchema = z.object({
  email: berkeleyEmail,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80, "That name is too long."),
  email: berkeleyEmail,
  password: z.string().min(8, "Use at least 8 characters for your password.").max(72, "Use at most 72 characters for your password."),
});

export const magicLinkSchema = z.object({ email: berkeleyEmail });
