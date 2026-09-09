import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getTextRepository } from "../../server/repositories/text/index.js";
import type { TextRecord } from "../../server/repositories/text/types.js";
import { isAdminRequest } from "../../server/core/auth.js";
import { hashExtractionCode } from "../../server/core/hash.js";
import { createRecordId } from "../../server/core/id.js";
import { toTextView } from "../../server/core/text-view.js";
import { allowMethods, getJsonBody, sendError, sendSuccess } from "../../server/core/http.js";
import { calcExpiresAt, isExpirePreset, validateTextContent } from "../../server/core/validators.js";
import { getRequestBaseUrl } from "../../server/core/url.js";
import type { ExpirePreset } from "../../server/repositories/metadata/types.js";

type CreateBody = {
  content?: string;
  expiresPreset?: ExpirePreset;
  extractionCode?: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["GET", "POST"])) return;
  const repo = getTextRepository();

  if (req.method === "GET") {
    if (!isAdminRequest(req)) {
      sendError(res, "无权限访问", 401);
      return;
    }
    const records = await repo.list();
    const baseUrl = getRequestBaseUrl(req);
    const texts = records
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        ...toTextView(item),
        shareLink: `${baseUrl}/text/${item.id}`
      }));
    sendSuccess(res, { texts });
    return;
  }

  if (!isAdminRequest(req)) {
    sendError(res, "无权限上传", 401);
    return;
  }

  try {
    const body = getJsonBody<CreateBody>(req);
    if (typeof body.content !== "string") {
      sendError(res, "缺少文本内容", 422);
      return;
    }
    const contentError = validateTextContent(body.content);
    if (contentError) {
      sendError(res, contentError, 422);
      return;
    }
    if (!body.expiresPreset || !isExpirePreset(body.expiresPreset)) {
      sendError(res, "过期时间参数错误", 422);
      return;
    }

    const hashResult = body.extractionCode ? hashExtractionCode(body.extractionCode) : null;
    const record: TextRecord = {
      id: createRecordId(),
      content: body.content,
      charCount: body.content.length,
      uploadedAt: new Date().toISOString(),
      expiresAt: calcExpiresAt(body.expiresPreset),
      extractionCodeHash: hashResult?.hash ?? null,
      extractionCodeSalt: hashResult?.salt ?? null,
      deletedAt: null
    };

    await repo.create(record);
    const baseUrl = getRequestBaseUrl(req);
    sendSuccess(res, { id: record.id, shareLink: `${baseUrl}/text/${record.id}` }, "文本已创建", 201);
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "创建文本记录失败", 500);
  }
}
