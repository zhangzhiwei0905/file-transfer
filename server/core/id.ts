import crypto from "node:crypto";

// 与前端 src/utils/id.ts 同一字符集：去掉易混淆的 0/1/l/o。
const CHARS = "23456789abcdefghijkmnpqrstuvwxyz";

export function createRecordId(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let output = "";
  for (let i = 0; i < length; i += 1) {
    output += CHARS[bytes[i] % CHARS.length];
  }
  return output;
}
