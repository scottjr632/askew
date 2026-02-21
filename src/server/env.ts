import '@/lib/ensure-server';

import { z } from 'zod';
import 'dotenv/config';

const envSchema = z.object({
  RAILWAY_API_KEY: z.string().min(1).optional(),
  DATABASE_URL: z.string().min(1),
});

export const env = envSchema.parse(process.env);
