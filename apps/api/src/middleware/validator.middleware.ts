import { zValidator } from "@hono/zod-validator";
import type { ZodSchema } from "zod";
import { HttpStatus } from "../config/http-status";

export const validate = (
  target: "json" | "query" | "param" | "header",
  schema: ZodSchema,
) =>
  zValidator(target, schema, (result, context) => {
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      const summary = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join("; ");

      return context.json(
        {
          success: false,
          error: summary || "Invalid request payload",
          details,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  });
