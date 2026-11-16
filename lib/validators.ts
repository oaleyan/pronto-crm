import { z } from "zod";

export function formatValidationError(error: z.ZodError) {
  return z.flattenError(error);
}

const phone = z
  .string()
  .trim()
  .regex(/^\+?[1-9]\d{7,14}$/, "Informe o telefone no padrão internacional, ex.: +5511999999999.");

const legacyCuid = z.string().regex(/^c[a-z0-9]{24}$/, "Identificador inválido.");
const entityId = z.union([z.cuid2(), legacyCuid]);

export const createContactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone,
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  notes: z.string().trim().max(2000).optional(),
});

export const updateContactSchema = createContactSchema.partial();

export const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  category: z.string().trim().max(80).optional(),
  unit: z.string().trim().min(1).max(40).default("unidade"),
  price: z.coerce.number().positive().max(9_999_999.99),
  currency: z.string().trim().length(3).default("BRL").transform((value) => value.toUpperCase()),
  active: z.boolean().default(true),
});

export const updateServiceSchema = createServiceSchema.partial();

export const preQuoteSchema = z.object({
  message: z.string().trim().min(10).max(5000),
  contactId: entityId.optional(),
});

export const createHistorySchema = z.object({
  content: z.string().trim().min(1).max(5000),
  direction: z.enum(["INBOUND", "OUTBOUND", "INTERNAL"]).default("INTERNAL"),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const sendWhatsAppSchema = z.object({
  contactId: entityId,
  message: z.string().trim().min(1).max(4096),
});
