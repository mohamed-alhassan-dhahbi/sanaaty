import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),

  AI_PROVIDER: z.enum(['gemini', 'groq']).default('gemini'),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default('gemini-2.0-flash'),

  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(500).max(30000).default(8000),
  AI_MAX_QUERY_LENGTH: z.coerce.number().int().min(10).max(2000).default(500),
  AI_MAX_BODY_SIZE: z.string().min(2).default('16kb'),
  AI_RATE_LIMIT_TTL_MS: z.coerce.number().int().min(1000).default(60000),
  AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(20),

  SPRING_BOOT_BASE_URL: z.string().url().default('http://localhost:8080'),
  INTERNAL_SERVICE_API_KEY: z.string().min(1).optional(),
  CORS_ALLOWED_ORIGINS: z.string().default(''),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid environment configuration for fields: ${fields}`);
  }
  return parsed.data;
}
