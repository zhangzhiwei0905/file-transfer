import type { VercelRequest, VercelResponse } from "@vercel/node";
import { allowMethods, sendError, sendSuccess } from "../server/core/http.js";
import { firstQueryValue } from "../server/core/params.js";
import { verifyDownloadToken } from "../server/core/token.js";
import { calcFileStatus } from "../server/core/validators.js";
import { getTextRepository } from "../server/repositories/text/index.js";

// 文本上限 100k 字符（约 100KB），远低于 Serverless 4.5MB 响应限制，
// 无需 Edge 流式透传，直接走 Node runtime 返回 JSON。
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["GET"])) return;

  const id = firstQueryValue(req.query.id);
  if (!id) {
    sendError(res, "文本 ID 缺失", 422);
    return;
  }

  const repo = getTextRepository();
  const record = await repo.getById(id);
  if (!record || record.deletedAt) {
    sendError(res, "文本不存在", 404);
    return;
  }

  if (calcFileStatus(record.expiresAt, record.deletedAt) === "expired") {
    sendError(res, "文本已过期", 410);
    return;
  }

  if (record.extractionCodeHash) {
    const token = firstQueryValue(req.query.token);
    if (!token || !verifyDownloadToken(token, id)) {
      sendError(res, "请先完成提取码验证", 403);
      return;
    }
  }

  sendSuccess(res, { content: record.content });
}
