import { z } from "zod";

const phoneSchema = z.string().trim().min(7).max(20).regex(/^[0-9+() -]+$/);

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  email: z.string().trim().toLowerCase().email(),
});

export const customerSearchSchema = z.object({
  phone: phoneSchema,
});
