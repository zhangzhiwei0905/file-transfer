import type { VercelRequest, VercelResponse } from "@vercel/node";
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

  res.setHeader("Cache-Control", "no-store");
  res.redirect(record.blobUrl);
}
