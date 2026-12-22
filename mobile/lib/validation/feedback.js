import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "Enter a valid 10-digit phone number.");

const customerDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name is too long."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address.")
    .transform((value) => value.toLowerCase()),
});

const feedbackTextSchema = z
  .string()
  .trim()
  .min(1, "Feedback is required.")
  .max(1_000, "Feedback must be 1,000 characters or fewer.");

export { customerDetailsSchema, feedbackTextSchema, phoneSchema };
