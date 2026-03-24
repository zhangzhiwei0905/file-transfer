import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createDownloadToken } from "../../../server/core/token.js";
import { allowMethods, getJsonBody, sendError, sendSuccess } from "../../../server/core/http.js";
import { firstQueryValue } from "../../../server/core/params.js";
import { calcFileStatus } from "../../../server/core/validators.js";
import { getMetadataRepository } from "../../../server/repositories/metadata/index.js";
import { verifyExtractionCode } from "../../../server/core/hash.js";

type VerifyBody = {
  extractionCode?: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["POST"])) return;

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

  if (calcFileStatus(record.expiresAt, record.deletedAt) === "expired") {
    sendError(res, "文件已过期", 410);
    return;
  }

  if (!record.extractionCodeHash || !record.extractionCodeSalt) {
    sendError(res, "该文件不需要提取码", 422);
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

    const token = createDownloadToken(id);
    sendSuccess(res, { downloadToken: token }, "提取码验证通过");
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "验证失败", 500);
  }
}
