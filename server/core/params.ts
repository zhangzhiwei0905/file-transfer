export function firstQueryValue(input: string | string[] | undefined): string | null {
  if (!input) return null;
  return Array.isArray(input) ? input[0] : input;
}
