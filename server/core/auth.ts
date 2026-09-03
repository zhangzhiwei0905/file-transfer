import crypto from "node:crypto";
import type { VercelRequest } from "@vercel/node";
import { env } from "../config/env.js";
import { parseCookieHeader } from "./http.js";

export const ADMIN_SESSION_COOKIE = "admin_session";

export function verifyAdminPassword(inputPassword: string): boolean {
  const expected = Buffer.from(env.adminUploadPassword);
  const input = Buffer.from(inputPassword);
  if (expected.length !== input.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, input);
}

export function createAdminSessionToken(): string {
  const issuedAt = Date.now().toString();
  const signature = crypto.createHmac("sha256", env.adminSessionSecret).update(issuedAt).digest("hex");
  return `${issuedAt}.${signature}`;
}

export function verifyAdminSessionToken(token: string): boolean {
  const [issuedAt, signature] = token.split(".");
  if (!issuedAt || !signature) return false;

  const maxAgeMs = 1000 * 60 * 60 * 24 * 7;
  const issuedAtMs = Number(issuedAt);
  if (!Number.isFinite(issuedAtMs)) return false;
  if (Date.now() - issuedAtMs > maxAgeMs) return false;

  const expectedSignature = crypto.createHmac("sha256", env.adminSessionSecret).update(issuedAt).digest("hex");
  const expected = Buffer.from(expectedSignature);
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function isAdminRequest(req: VercelRequest): boolean {
  const cookies = parseCookieHeader(req.headers.cookie);
  const token = cookies[ADMIN_SESSION_COOKIE];
  if (!token) return false;
  return verifyAdminSessionToken(token);
}
