import { env } from "../config/env.js";

/**
 * verifyDownloadToken 的 Edge 运行时版本：不依赖 node:crypto，用 Web Crypto。
 * 签名定义与 server/core/token.ts 完全一致：
 *   token = base64url(JSON payload) + "." + hex(HMAC-SHA256(base64url-body, DOWNLOAD_TOKEN_SECRET))
 * 因此 file-verify.ts（node，签发）与本文件（edge，校验）互通。
 */

type DownloadTokenPayload = {
  fileId: string;
  exp: number;
};

async function hmacSha256Hex(body: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function decodeBase64UrlToString(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

export async function verifyDownloadTokenEdge(token: string, expectedFileId: string): Promise<boolean> {
  try {
    const [body, signature] = token.split(".");
    if (!body || !signature) return false;

    const expectedSignature = await hmacSha256Hex(body, env.downloadTokenSecret);
    if (!timingSafeEqualHex(expectedSignature, signature)) return false;

    const payload = JSON.parse(decodeBase64UrlToString(body)) as DownloadTokenPayload;
    if (payload.fileId !== expectedFileId) return false;
    if (payload.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}
