import { z } from 'zod';

export const ASSISTANT_INTENTS = [
  'FIND_PRODUCT',
  'FIND_SHOP',
  'FIND_ARTISAN',
  'FIND_SERVICE',
  'FIND_PRODUCT_AND_SERVICE',
  'ASK_CLARIFICATION',
  'OUT_OF_SCOPE',
] as const;

export type AssistantIntent = (typeof ASSISTANT_INTENTS)[number];

export const parsedIntentSchema = z
  .object({
    intent: z.enum(ASSISTANT_INTENTS),
    keyword: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    condition: z.enum(['NEUF', 'OCCASION']).optional(),
    minimumPrice: z.number().finite().min(0).max(1_000_000).optional(),
    maximumPrice: z.number().finite().min(0).max(1_000_000).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    radiusKm: z.number().finite().min(0.5).max(200).optional(),
    clarificationQuestion: z.string().trim().min(1).max(240).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.minimumPrice !== undefined &&
      data.maximumPrice !== undefined &&
      data.minimumPrice > data.maximumPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minimumPrice'],
        message: 'minimumPrice must not exceed maximumPrice',
      });
    }
  });

export type ParsedIntent = z.infer<typeof parsedIntentSchema>;

export function sanitizeUserQuery(raw: string, maxLength: number): string {
  const cleaned = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}
