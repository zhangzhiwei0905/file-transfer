import type { VercelRequest } from "@vercel/node";

export function getRequestBaseUrl(req: VercelRequest): string {
  const proto = (req.headers["x-forwarded-proto"] as string | undefined) ?? "https";
  const host = req.headers.host ?? "localhost:5173";
  return `${proto}://${host}`;
}
