import { describe, expect, it } from "vitest";
import { hashExtractionCode, verifyExtractionCode } from "./hash.js";

describe("提取码哈希", () => {
  it("同一码 + 同一 salt → 验证通过", () => {
    const { salt, hash } = hashExtractionCode("abc123");
    expect(verifyExtractionCode("abc123", salt, hash)).toBe(true);
  });

  it("错误码 → 验证失败", () => {
    const { salt, hash } = hashExtractionCode("abc123");
    expect(verifyExtractionCode("abc124", salt, hash)).toBe(false);
    expect(verifyExtractionCode("", salt, hash)).toBe(false);
  });

  it("每次生成的 salt 不同", () => {
    const a = hashExtractionCode("same");
    const b = hashExtractionCode("same");
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });

  it("换 salt 后原 hash 不再匹配", () => {
    const { hash } = hashExtractionCode("secret");
    const other = hashExtractionCode("secret");
    expect(verifyExtractionCode("secret", other.salt, hash)).toBe(false);
  });

  it("支持中文提取码", () => {
    const { salt, hash } = hashExtractionCode("取件码你好");
    expect(verifyExtractionCode("取件码你好", salt, hash)).toBe(true);
    expect(verifyExtractionCode("取件码", salt, hash)).toBe(false);
  });
});
