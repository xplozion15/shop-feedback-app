import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: z.string().min(8),
});

export const loginSchema = registerSchema.pick({ email: true, password: true });
