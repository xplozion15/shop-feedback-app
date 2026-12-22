import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3000),
});

const env = envSchema.parse(process.env);

export { env };
