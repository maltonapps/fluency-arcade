/** Postgres unique violation, possibly wrapped by drizzle. */
export function isDuplicate(error: unknown): boolean {
  for (
    let e = error;
    e && typeof e === "object";
    e = (e as { cause?: unknown }).cause
  ) {
    if ((e as { code?: unknown }).code === "23505") {
      return true;
    }
  }

  return false;
}
