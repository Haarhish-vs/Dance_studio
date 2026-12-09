import { z } from "zod";
import { apiErrorResponse } from "@/lib/api/response";

export type JsonBodyResult<Schema extends z.ZodType> =
  | { success: true; data: z.infer<Schema> }
  | { success: false; response: Response };

export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
  options: { includeValidationIssues?: boolean } = {},
): Promise<JsonBodyResult<Schema>> {
  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return {
      success: false,
      response: apiErrorResponse(
        "INVALID_JSON",
        "Request body must be valid JSON.",
        400,
      ),
    };
  }

  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    const details = options.includeValidationIssues
      ? ` ${parsed.error.issues
          .map(
            (issue) =>
              `${issue.path.join(".") || "request"}: ${issue.message}`,
          )
          .join("; ")}`
      : "";
    return {
      success: false,
      response: apiErrorResponse(
        "VALIDATION_ERROR",
        `Request body validation failed.${details}`,
        400,
      ),
    };
  }

  return { success: true, data: parsed.data };
}
