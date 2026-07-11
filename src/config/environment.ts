import { z } from 'zod';

const booleanFromEnvironment = z.preprocess((value) => {
  if (typeof value !== 'string') return value;
  return value.toLowerCase() === 'true';
}, z.boolean());

const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().max(65_535).default(3000),
    API_PREFIX: z.string().min(1).default('api/v1'),
    MONGODB_URI: z
      .string()
      .min(1)
      .default('mongodb://127.0.0.1:27017/snipbook'),
    MONGODB_DNS_SERVERS: z
      .string()
      .optional()
      .transform((value) =>
        value
          ? value
              .split(',')
              .map((server) => server.trim())
              .filter(Boolean)
          : undefined,
      ),
    MONGODB_LAZY_CONNECTION: booleanFromEnvironment.default(true),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:8081')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    SWAGGER_ENABLED: booleanFromEnvironment.default(true),
    JWT_ACCESS_SECRET: z
      .string()
      .min(32)
      .default('development-access-secret-change-me'),
    JWT_VERIFICATION_SECRET: z
      .string()
      .min(32)
      .default('development-verification-secret-change-me'),
    OTP_HASH_SECRET: z
      .string()
      .min(32)
      .default('development-otp-secret-change-me-now'),
    OTP_FIXED_CODE: z
      .string()
      .regex(/^\d{6}$/)
      .optional(),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  })
  .superRefine((environment, context) => {
    if (environment.NODE_ENV === 'production' && environment.OTP_FIXED_CODE) {
      context.addIssue({
        code: 'custom',
        path: ['OTP_FIXED_CODE'],
        message: 'OTP_FIXED_CODE is forbidden in production.',
      });
    }
  });

export type AppEnvironment = z.infer<typeof environmentSchema>;

export function validateEnvironment(
  environment: Record<string, unknown>,
): AppEnvironment {
  const result = environmentSchema.safeParse(environment);

  if (!result.success) {
    throw new Error(`Invalid environment: ${z.prettifyError(result.error)}`);
  }

  return result.data;
}
