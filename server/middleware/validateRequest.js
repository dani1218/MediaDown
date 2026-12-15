import { z } from 'zod';

const analysisIdSchema = z.string().uuid('The analysisId is invalid.');
const urlSchema = z.string().trim().min(8, 'Paste a public social media URL.').max(2048, 'That URL is too long.');

export const analyzeSchema = z.object({
  url: urlSchema,
});

export const startSchema = z
  .object({
    analysisId: analysisIdSchema.optional(),
    url: urlSchema.optional(),
    formatId: z.string().max(220).optional(),
    format: z.string().max(16).optional(),
    quality: z.string().max(80).optional(),
    itemId: z.string().max(80).optional(),
    itemIndex: z.number().int().min(0).max(50).optional(),
    archiveAll: z.boolean().optional(),
  })
  .refine((value) => Boolean(value.analysisId || value.url), {
    message: 'Provide an analyzed link or analysisId to start a download.',
    path: ['analysisId'],
  })
  .refine((value) => !(value.itemId && Number.isInteger(value.itemIndex)), {
    message: 'Provide either itemId or itemIndex, not both.',
    path: ['itemId'],
  });

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(result.error);
      return;
    }
    req.validatedBody = result.data;
    next();
  };
}
