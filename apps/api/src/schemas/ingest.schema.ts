import { z } from "zod";

export const IngestRequestSchema = z.object({
  // "user.login", "billing.updated" — resource.verb format
  action: z
    .string()
    .min(1, "action is required")
    .regex(
      /^[a-z]+(\.[a-z]+)+$/,
      "action must be format: resource.verb e.g. user.login",
    ),

  actor: z.record(z.string(), z.unknown()).refine((val) => "id" in val, {
    message: "actor must have an id field",
  }),

  target: z.record(z.string(), z.unknown()).optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),

  idempotencyKey: z.string().min(1).refine(key => new TextEncoder().encode(key).length <= 256, "Key exceeds 256 bytes").optional(),

  chainVersion: z.number().int().min(1).optional(),

  hashAlgorithm: z.enum(["sha384", "sha512"]).optional(),
}).refine(event => new TextEncoder().encode(JSON.stringify(event)).length <= 65536, "Event exceeds 64 KiB");

// Schema se automatically TypeScript type ban jaati hai
export type IngestRequest = z.infer<typeof IngestRequestSchema>;

export const BatchIngestRequestSchema = z.object({
  events: z
    .array(IngestRequestSchema)
    .min(1, "Batch must contain at least 1 log entry")
    .max(100, "Batch cannot exceed 100 log entries"),
});

export type BatchIngestRequest = z.infer<typeof BatchIngestRequestSchema>;
