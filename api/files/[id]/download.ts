import type { VercelRequest, VercelResponse } from "@vercel/node";
import { buildAttachmentDisposition } from "../../../server/core/download.js";
import { allowMethods, sendError } from "../../../server/core/http.js";
import { firstQueryValue } from "../../../server/core/params.js";
import { verifyDownloadToken } from "../../../server/core/token.js";
import { calcFileStatus } from "../../../server/core/validators.js";
import { getMetadataRepository } from "../../../server/repositories/metadata/index.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["GET"])) return;

  const id = firstQueryValue(req.query.id);
  if (!id) {
    sendError(res, "文件 ID 缺失", 422);
    return;
  }

  const repo = getMetadataRepository();
  const record = await repo.getById(id);
  if (!record || record.deletedAt) {
    sendError(res, "文件不存在", 404);
    return;
  }

  const status = calcFileStatus(record.expiresAt, record.deletedAt);
  if (status === "expired") {
    sendError(res, "文件已过期", 410);
    return;
  }

  if (record.extractionCodeHash) {
    const token = firstQueryValue(req.query.token);
    if (!token || !verifyDownloadToken(token, id)) {
      sendError(res, "请先完成提取码验证", 403);
      return;
    }
  }

  try {
    const upstream = await fetch(record.blobUrl);
    if (!upstream.ok) {
      sendError(res, "文件下载失败", 502);
      return;
    }

    const contentType = upstream.headers.get("content-type") ?? record.mimeType ?? "application/octet-stream";
    const contentLength = upstream.headers.get("content-length");
    const buffer = Buffer.from(await upstream.arrayBuffer());

    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", buildAttachmentDisposition(record.fileName));
    if (contentLength) {
      res.setHeader("Content-Length", contentLength);
    }
    res.status(200).send(buffer);
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "文件下载失败", 500);
  }
}
