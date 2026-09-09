import { describe, expect, it } from "vitest";
import { toTextView } from "./text-view.js";
import type { TextRecord } from "../repositories/text/types.js";

function buildRecord(patch: Partial<TextRecord> = {}): TextRecord {
  return {
    id: "abc12345",
    content: "secret text",
    charCount: 11,
    uploadedAt: "2026-09-09T00:00:00Z",
    expiresAt: null,
    extractionCodeHash: null,
    extractionCodeSalt: null,
    deletedAt: null,
    ...patch
  };
}

describe("toTextView", () => {
  it("只暴露元信息，不含内容与提取码哈希字段", () => {
    const view = toTextView(buildRecord({ extractionCodeHash: "hash", extractionCodeSalt: "salt" }));
    expect(view).toEqual({
      id: "abc12345",
      charCount: 11,
      uploadedAt: "2026-09-09T00:00:00Z",
      expiresAt: null,
      requiresExtractionCode: true,
      status: "active"
    });
    expect(JSON.stringify(view)).not.toContain("secret text");
    expect(JSON.stringify(view)).not.toContain("hash");
    expect(JSON.stringify(view)).not.toContain("salt");
  });
  it("deletedAt 存在 → status=deleted", () => {
    expect(toTextView(buildRecord({ deletedAt: "2026-09-09T01:00:00Z" })).status).toBe("deleted");
  });
  it("expiresAt 在过去 → status=expired", () => {
    expect(toTextView(buildRecord({ expiresAt: "2000-01-01T00:00:00Z" })).status).toBe("expired");
  });
});
