/**
 * Given name for greetings. Sandbox names put the family name first in capitals
 * ("MAO Socheata"); seeded names are given-name first ("Srey Mao").
 */
export function firstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  const isFamily = (p: string) => p.length > 1 && p === p.toUpperCase() && /[A-Z]/.test(p);
  if (isFamily(parts[0])) return parts.slice(1).join(" ");
  return parts[0];
}
