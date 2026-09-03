import { describe, expect, it } from "vitest";
import { buildAttachmentDisposition } from "./download.js";

// 解析 Content-Disposition，便于断言
function parse(header: string): { fallback: string; encoded: string } {
  const fallbackMatch = header.match(/filename="([^"]*)"/);
  const encodedMatch = header.match(/filename\*=UTF-8''([^;]+)$/);
  if (!fallbackMatch || !encodedMatch) {
    throw new Error(`格式不符: ${header}`);
  }
  return { fallback: fallbackMatch[1], encoded: encodedMatch[1] };
}

describe("buildAttachmentDisposition", () => {
  it("总是以 attachment 开头，且同时给出 filename 与 filename*", () => {
    const h = buildAttachmentDisposition("report.pdf");
    expect(h.startsWith("attachment; ")).toBe(true);
    expect(h).toContain('filename="report.pdf"');
    expect(h).toContain("filename*=UTF-8''report.pdf");
  });

  it("中文 + 空格 + 括号：filename* 用百分号编码，round-trips 回原名", () => {
    const name = "测试 报告(v2).tar.gz";
    const { fallback, encoded } = parse(buildAttachmentDisposition(name));
    expect(decodeURIComponent(encoded)).toBe(name);
    // 括号必须被转义（RFC 5987 不允许裸括号）
    expect(encoded).not.toMatch(/[()]/);
    // 空格必须编码为 %20，不能是裸空格或 +
    expect(encoded).toContain("%20");
    expect(encoded).not.toContain(" ");
    expect(encoded).not.toContain("+");
    // ASCII 回退把非 ASCII 变成 _，保留扩展名字符
    expect(fallback).toBe("__ __(v2).tar.gz");
  });

  it("emoji 文件名：round-trips", () => {
    const name = "😀 文件.png";
    const { encoded, fallback } = parse(buildAttachmentDisposition(name));
    expect(decodeURIComponent(encoded)).toBe(name);
    expect(fallback).toBe("__ __.png"); // emoji 占 2 个 UTF-16 code unit → 2 个 _
  });

  it("含双引号和反斜杠：filename 回退里不出现裸引号/反斜杠（否则 header 被破坏）", () => {
    const name = 'a"b\\c.txt';
    const { fallback, encoded } = parse(buildAttachmentDisposition(name));
    expect(fallback).not.toContain('"');
    expect(fallback).not.toContain("\\");
    expect(decodeURIComponent(encoded)).toBe(name);
  });

  it("含回车换行：被清洗，不产生头注入", () => {
    const name = "a\r\nb.txt";
    const h = buildAttachmentDisposition(name);
    expect(h).not.toContain("\r");
    expect(h).not.toContain("\n");
  });

  it("纯 ASCII 名原样保留在 filename 回退里", () => {
    const { fallback } = parse(buildAttachmentDisposition("my-file_2024.zip"));
    expect(fallback).toBe("my-file_2024.zip");
  });

  it("空文件名回退为 download", () => {
    const { fallback } = parse(buildAttachmentDisposition(""));
    expect(fallback).toBe("download");
  });

  it("全非 ASCII 名回退为全下划线（非空），filename* 仍可 round-trip", () => {
    const name = "文档";
    const { fallback, encoded } = parse(buildAttachmentDisposition(name));
    expect(fallback).toBe("__");
    expect(decodeURIComponent(encoded)).toBe(name);
  });

  it("超长文件名不抛异常且 round-trips", () => {
    const name = "长".repeat(300) + ".txt";
    const { encoded } = parse(buildAttachmentDisposition(name));
    expect(decodeURIComponent(encoded)).toBe(name);
  });

  it("单引号和星号被转义", () => {
    const { encoded } = parse(buildAttachmentDisposition("a'b*c.txt"));
    expect(encoded).not.toContain("'");
    expect(encoded).not.toContain("*");
    expect(decodeURIComponent(encoded)).toBe("a'b*c.txt");
  });
});
