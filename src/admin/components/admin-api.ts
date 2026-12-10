import { z } from "zod";

const successSchema = z
  .object({
    ok: z.literal(true),
    id: z.string().optional(),
    slug: z.string().optional(),
    warning: z.string().nullable().optional(),
  })
  .strict();

const errorSchema = z
  .object({ error: z.string().optional() })
  .passthrough();

export async function sendAdminMutation(
  endpoint: string,
  method: "POST" | "PATCH" | "DELETE",
  payload: Record<string, unknown>,
) {
  const response = await fetch(endpoint, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let input: unknown;
  try {
    input = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    const parsedError = errorSchema.safeParse(input);
    throw new Error(
      parsedError.success && parsedError.data.error
        ? parsedError.data.error
        : `The request failed (HTTP ${response.status}).`,
    );
  }

  const parsed = successSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("The server returned an invalid success response.");
  }

  return parsed.data;
}
