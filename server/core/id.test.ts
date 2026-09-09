import { describe, expect, it } from "vitest";
import { createRecordId } from "./id.js";

const allowedChars = new Set("23456789abcdefghijkmnpqrstuvwxyz".split(""));

describe("createRecordId", () => {
  it("返回指定长度且只含无歧义字符", () => {
    const id = createRecordId(8);
    expect(id).toHaveLength(8);
    for (const char of id) {
      expect(allowedChars.has(char)).toBe(true);
    }
  });
  it("不含易混淆的 0/1/l/o", () => {
    for (let i = 0; i < 50; i += 1) {
      const id = createRecordId(16);
      expect(id).not.toMatch(/[01lo]/);
    }
  });
  it("多次生成不重复", () => {
    const ids = new Set(Array.from({ length: 50 }, () => createRecordId()));
    expect(ids.size).toBe(50);
  });
});
