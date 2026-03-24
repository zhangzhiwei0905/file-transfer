import type { VercelRequest, VercelResponse } from "@vercel/node";

export function sendSuccess<T>(res: VercelResponse, data: T, message?: string, statusCode = 200): void {
  res.status(statusCode).json({ success: true, message, data });
}

export function sendError(res: VercelResponse, message: string, statusCode = 400): void {
  res.status(statusCode).json({ success: false, message });
}

export function allowMethods(req: VercelRequest, res: VercelResponse, methods: string[]): boolean {
  if (!req.method || !methods.includes(req.method)) {
    sendError(res, "请求方法不支持", 405);
    return false;
  }
  return true;
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  return cookieHeader.split(";").reduce<Record<string, string>>((acc, part) => {
    const [key, ...rest] = part.trim().split("=");
    acc[key] = decodeURIComponent(rest.join("="));
    return acc;
  }, {});
}

export function setCookie(res: VercelResponse, key: string, value: string, maxAgeSeconds: number): void {
  const cookieParts = [
    `${key}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Secure",
    `Max-Age=${maxAgeSeconds}`
  ];
  res.setHeader("Set-Cookie", cookieParts.join("; "));
}

export function clearCookie(res: VercelResponse, key: string): void {
  const cookieParts = [`${key}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Secure", "Max-Age=0"];
  res.setHeader("Set-Cookie", cookieParts.join("; "));
}

export function getJsonBody<T>(req: VercelRequest): T {
  if (!req.body) {
    throw new Error("请求体为空");
  }

  if (typeof req.body === "string") {
    return JSON.parse(req.body) as T;
  }

  return req.body as T;
}
