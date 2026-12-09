import "server-only";

type SupabaseQueryResult<T> = {
  data: T;
  error: { code: string; message: string } | null;
};

export class SupabaseQueryError extends Error {
  readonly code: string;

  constructor(code: string) {
    super("Supabase query failed.");
    this.name = "SupabaseQueryError";
    this.code = code;
  }
}

export async function executeSupabaseQuery<T>(
  query: PromiseLike<SupabaseQueryResult<T>>,
): Promise<T> {
  const { data, error } = await query;

  if (error) {
    throw new SupabaseQueryError(error.code);
  }

  return data;
}
