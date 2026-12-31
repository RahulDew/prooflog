import { z } from "zod";

export const API_KEY_SCOPES = ["logs:write", "logs:read", "logs:verify"] as const;

export const CreateApiKeySchema = z.object({
  operationId: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Key name is required")
    .max(80, "Key name must be 80 characters or fewer"),
  scopes: z
    .array(z.enum(API_KEY_SCOPES))
    .min(1, "Select at least one permission scope")
    .transform((scopes) => Array.from(new Set(scopes))),
  expiresAt: z
    .string()
    .datetime({ message: "expiresAt must be a valid ISO-8601 datetime" })
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      "expiresAt must be in the future",
    )
    .optional(),
});

export type CreateApiKeyRequest = z.infer<typeof CreateApiKeySchema>;

export const ApiKeyIdParamSchema = z.object({
  id: z.string().uuid("Invalid API key ID"),
});

export type ApiKeyIdParam = z.infer<typeof ApiKeyIdParamSchema>;
