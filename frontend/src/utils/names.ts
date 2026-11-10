// Shared helpers for splitting and comparing display names.

/**
 * Split a free-form full name ("Ada Lovelace" / "Mary Jane Watson") into
 * first_name (first token) and last_name (everything after it).
 */
export function splitFullName(fullName: string): {
  first_name: string;
  last_name: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const [first_name = "", ...rest] = parts;
  return { first_name, last_name: rest.join(" ") };
}

/**
 * Case/whitespace-insensitive comparison of a typed full name against a
 * first/last pair, so datalist values match records reliably.
 */
export function namesMatch(
  typed: string,
  firstName: string,
  lastName: string,
): boolean {
  const normalize = (s: string) =>
    s.trim().replace(/\s+/g, " ").toLowerCase();
  return normalize(typed) === normalize(`${firstName} ${lastName}`);
}
