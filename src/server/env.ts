import '@/lib/ensure-server';

import { z } from 'zod';
import 'dotenv/config';

const envSchema = z
  .object({
    RAILWAY_API_KEY: z.string().min(1).optional(),
    RAILWAY_API_TOKEN: z.string().min(1).optional(),
    DATABASE_URL: z.string().min(1),
    BASIC_AUTH_CREDENTIALS: z.string().min(1).optional(),
    BASIC_AUTH_USERNAME: z.string().min(1).optional(),
    BASIC_AUTH_PASSWORD: z.string().min(1).optional(),
  })
  .transform((raw) => ({
    ...raw,
    RAILWAY_API_KEY: raw.RAILWAY_API_KEY ?? raw.RAILWAY_API_TOKEN,
  }));

export const env = envSchema.parse(process.env);
