import { describe, expect, it } from "vitest";
import { calcExpiresAt, calcFileStatus, isExpirePreset, validateTextContent } from "./validators.js";

describe("isExpirePreset", () => {
  it("接受 1d / 7d / 30d / never", () => {
    for (const v of ["1d", "7d", "30d", "never"]) {
      expect(isExpirePreset(v)).toBe(true);
    }
  });
  it("拒绝其它值", () => {
    for (const v of ["", "1", "2d", "forever", "1D", "7 d"]) {
      expect(isExpirePreset(v)).toBe(false);
    }
  });
});

describe("calcExpiresAt", () => {
  it("never → null", () => {
    expect(calcExpiresAt("never")).toBeNull();
  });
  it("1d / 7d / 30d → 对应天数后的 ISO 字符串", () => {
    const now = Date.now();
    for (const [preset, days] of [
      ["1d", 1],
      ["7d", 7],
      ["30d", 30]
    ] as const) {
      const iso = calcExpiresAt(preset);
      expect(iso).not.toBeNull();
      const diffDays = (new Date(iso as string).getTime() - now) / 86_400_000;
      expect(diffDays).toBeGreaterThan(days - 0.01);
      expect(diffDays).toBeLessThan(days + 0.01);
    }
  });
});

describe("calcFileStatus", () => {
  it("deletedAt 存在 → deleted（优先于一切）", () => {
    expect(calcFileStatus(null, "2020-01-01T00:00:00Z")).toBe("deleted");
    expect(calcFileStatus("2999-01-01T00:00:00Z", "2020-01-01T00:00:00Z")).toBe("deleted");
  });
  it("expiresAt 为 null 且未删 → active", () => {
    expect(calcFileStatus(null, null)).toBe("active");
  });
  it("expiresAt 在过去 → expired", () => {
    expect(calcFileStatus("2000-01-01T00:00:00Z", null)).toBe("expired");
  });
  it("expiresAt 在未来 → active", () => {
    expect(calcFileStatus("2999-01-01T00:00:00Z", null)).toBe("active");
  });
});

describe("validateTextContent", () => {
  it("空字符串与纯空白 → 拒绝", () => {
    expect(validateTextContent("")).toBe("文本内容不能为空");
    expect(validateTextContent("   \n\t ")).toBe("文本内容不能为空");
  });
  it("正常文本 → null", () => {
    expect(validateTextContent("hello")).toBeNull();
    expect(validateTextContent("  前后保留空白  ")).toBeNull();
  });
  it("超过上限 → 拒绝（按原始长度计，不按 trim 后）", () => {
    const tooLong = "a".repeat(100_001);
    expect(validateTextContent(tooLong)).toContain("文本长度超出限制");
    expect(validateTextContent(`  ${tooLong}  `)).toContain("文本长度超出限制");
  });
  it("恰好等于上限 → 允许", () => {
    expect(validateTextContent("a".repeat(100_000))).toBeNull();
  });
});
