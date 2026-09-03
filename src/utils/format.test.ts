import { describe, expect, it } from "vitest";
import { formatDate, formatFileSize } from "./format";

describe("formatFileSize", () => {
  it("B / KB / MB / GB 分档", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1023)).toBe("1023 B");
    expect(formatFileSize(1024)).toBe("1.0 KB");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(1024 * 1024)).toBe("1.0 MB");
    expect(formatFileSize(100 * 1024 * 1024)).toBe("100.0 MB");
    expect(formatFileSize(1024 * 1024 * 1024)).toBe("1.0 GB");
    expect(formatFileSize(3.5 * 1024 * 1024 * 1024)).toBe("3.5 GB");
  });
});

describe("formatDate", () => {
  it("null → 永不过期", () => {
    expect(formatDate(null)).toBe("永不过期");
  });
  it("合法日期字符串 → 非空本地化字符串", () => {
    expect(formatDate("2026-01-02T03:04:05Z").length).toBeGreaterThan(0);
  });
});
