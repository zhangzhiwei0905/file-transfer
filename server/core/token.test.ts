import { describe, expect, it } from "vitest";
import { createDownloadToken, verifyDownloadToken } from "./token.js";
import { verifyDownloadTokenEdge } from "./token-edge.js";

describe("verifyDownloadToken (node)", () => {
  it("刚签发的 token 对同一 fileId 通过", () => {
    const token = createDownloadToken("file123");
    expect(verifyDownloadToken(token, "file123")).toBe(true);
  });

  it("fileId 不匹配 → false", () => {
    const token = createDownloadToken("file123");
    expect(verifyDownloadToken(token, "other")).toBe(false);
  });

  it("已过期 → false", () => {
    const token = createDownloadToken("file123", -10);
    expect(verifyDownloadToken(token, "file123")).toBe(false);
  });

  it("签名被篡改 → false", () => {
    const token = createDownloadToken("file123");
    const [body] = token.split(".");
    expect(verifyDownloadToken(`${body}.deadbeef`, "file123")).toBe(false);
  });

  it("body 被篡改 → false", () => {
    const token = createDownloadToken("file123");
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ fileId: "file123", exp: 9_999_999_999 })).toString("base64url");
    expect(verifyDownloadToken(`${forged}.${sig}`, "file123")).toBe(false);
  });

  it("畸形字符串不抛异常，返回 false", () => {
    for (const bad of ["", ".", "a.b.c", "no-dot", "!!!.###", "%%%.%%%"]) {
      expect(verifyDownloadToken(bad, "file123")).toBe(false);
    }
  });
});

describe("verifyDownloadTokenEdge (web crypto) 与 node 版互通", () => {
  it("node 签发的 token 能被 edge 校验通过", async () => {
    const token = createDownloadToken("edge-file");
    expect(await verifyDownloadTokenEdge(token, "edge-file")).toBe(true);
  });

  it("edge 版：fileId 不符 / 过期 / 篡改 / 畸形 → false", async () => {
    expect(await verifyDownloadTokenEdge(createDownloadToken("a"), "b")).toBe(false);
    expect(await verifyDownloadTokenEdge(createDownloadToken("a", -10), "a")).toBe(false);
    const t = createDownloadToken("a");
    expect(await verifyDownloadTokenEdge(`${t.split(".")[0]}.deadbeef`, "a")).toBe(false);
    for (const bad of ["", ".", "a.b.c", "no-dot"]) {
      expect(await verifyDownloadTokenEdge(bad, "a")).toBe(false);
    }
  });
});
