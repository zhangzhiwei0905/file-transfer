import crypto from "node:crypto";

export type CodeHashResult = {
  salt: string;
  hash: string;
};

export function hashExtractionCode(code: string): CodeHashResult {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(code, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyExtractionCode(input: string, salt: string, hash: string): boolean {
  const inputHash = crypto.scryptSync(input, salt, 64).toString("hex");
  const expected = Buffer.from(hash);
  const actual = Buffer.from(inputHash);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}
