import type { VercelRequest, VercelResponse } from "@vercel/node";
import { allowMethods, getJsonBody, sendError, sendSuccess } from "../server/core/http.js";
import { firstQueryValue } from "../server/core/params.js";
import { createDownloadToken } from "../server/core/token.js";
import { calcFileStatus } from "../server/core/validators.js";
import { verifyExtractionCode } from "../server/core/hash.js";
import { getTextRepository } from "../server/repositories/text/index.js";

type VerifyBody = {
  extractionCode?: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["POST"])) return;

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

  if (!record.extractionCodeHash || !record.extractionCodeSalt) {
    sendError(res, "该文本不需要提取码", 422);
    return;
  }

  try {
    const body = getJsonBody<VerifyBody>(req);
    if (!body.extractionCode) {
      sendError(res, "请输入提取码", 422);
      return;
    }

    const ok = verifyExtractionCode(body.extractionCode, record.extractionCodeSalt, record.extractionCodeHash);
    if (!ok) {
      sendError(res, "提取码错误", 403);
      return;
    }

    sendSuccess(res, { downloadToken: createDownloadToken(id) }, "提取码验证通过");
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "验证失败", 500);
  }
}
