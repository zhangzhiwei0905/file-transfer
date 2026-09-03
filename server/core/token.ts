import crypto from "node:crypto";
import { env } from "../config/env.js";

type DownloadTokenPayload = {
  fileId: string;
  exp: number;
};

export function createDownloadToken(fileId: string, expiresInSeconds = 300): string {
  const payload: DownloadTokenPayload = {
    fileId,
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds
  };

  const raw = JSON.stringify(payload);
  const body = Buffer.from(raw).toString("base64url");
  const signature = crypto.createHmac("sha256", env.downloadTokenSecret).update(body).digest("hex");
  return `${body}.${signature}`;
}

export function verifyDownloadToken(token: string, expectedFileId: string): boolean {
  try {
    const [body, signature] = token.split(".");
    if (!body || !signature) return false;

    const expectedSignature = crypto.createHmac("sha256", env.downloadTokenSecret).update(body).digest("hex");
    const expected = Buffer.from(expectedSignature);
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
      return false;
    }

    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as DownloadTokenPayload;
    if (payload.fileId !== expectedFileId) return false;
    if (payload.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}
