import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getMetadataRepository } from "../../server/repositories/metadata/index.js";
import type { ExpirePreset, FileRecord } from "../../server/repositories/metadata/types.js";
import { isAdminRequest } from "../../server/core/auth.js";
import { toFileView } from "../../server/core/file-view.js";
import { hashExtractionCode } from "../../server/core/hash.js";
import { allowMethods, getJsonBody, sendError, sendSuccess } from "../../server/core/http.js";
import { calcExpiresAt, isExpirePreset } from "../../server/core/validators.js";
import { getRequestBaseUrl } from "../../server/core/url.js";

type CreateBody = {
  id?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  blobUrl?: string;
  blobPathname?: string;
  expiresPreset?: ExpirePreset;
  extractionCode?: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["GET", "POST"])) return;
  const repo = getMetadataRepository();

  if (req.method === "GET") {
    if (!isAdminRequest(req)) {
      sendError(res, "无权限访问", 401);
      return;
    }
    const records = await repo.list();
    const baseUrl = getRequestBaseUrl(req);
    const files = records
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        ...toFileView(item),
        downloadLink: `${baseUrl}/download/${item.id}`
      }));
    sendSuccess(res, { files });
    return;
  }

  if (!isAdminRequest(req)) {
    sendError(res, "无权限上传", 401);
    return;
  }

  try {
    const body = getJsonBody<CreateBody>(req);
    if (!body.id || !body.fileName || !body.blobUrl || !body.blobPathname || !body.mimeType || !body.fileSize) {
      sendError(res, "缺少必要字段", 422);
      return;
    }
    if (!body.expiresPreset || !isExpirePreset(body.expiresPreset)) {
      sendError(res, "过期时间参数错误", 422);
      return;
    }

    const hashResult = body.extractionCode ? hashExtractionCode(body.extractionCode) : null;
    const record: FileRecord = {
      id: body.id,
      fileName: body.fileName,
      fileSize: body.fileSize,
      mimeType: body.mimeType,
      blobUrl: body.blobUrl,
      blobPathname: body.blobPathname,
      uploadedAt: new Date().toISOString(),
      expiresAt: calcExpiresAt(body.expiresPreset),
      extractionCodeHash: hashResult?.hash ?? null,
      extractionCodeSalt: hashResult?.salt ?? null,
      deletedAt: null
    };

    await repo.create(record);
    const baseUrl = getRequestBaseUrl(req);
    sendSuccess(res, { id: record.id, downloadLink: `${baseUrl}/download/${record.id}` }, "上传记录已创建", 201);
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "创建文件记录失败", 500);
  }
}
