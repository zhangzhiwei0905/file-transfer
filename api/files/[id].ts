import type { VercelRequest, VercelResponse } from "@vercel/node";
import { deleteBlobObject } from "../../server/blob/blob.service.js";
import { isAdminRequest } from "../../server/core/auth.js";
import { toFileView } from "../../server/core/file-view.js";
import { allowMethods, getJsonBody, sendError, sendSuccess } from "../../server/core/http.js";
import { firstQueryValue } from "../../server/core/params.js";
import { calcExpiresAt, calcFileStatus, isExpirePreset } from "../../server/core/validators.js";
import { getMetadataRepository } from "../../server/repositories/metadata/index.js";
import type { ExpirePreset } from "../../server/repositories/metadata/types.js";

type UpdateBody = {
  expiresPreset?: ExpirePreset;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["GET", "PATCH", "DELETE"])) return;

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

  if (req.method === "GET") {
    const status = calcFileStatus(record.expiresAt, record.deletedAt);
    if (status === "expired") {
      sendError(res, "文件已过期", 410);
      return;
    }
    sendSuccess(res, { file: toFileView(record) });
    return;
  }

  if (!isAdminRequest(req)) {
    sendError(res, "仅管理员可操作", 401);
    return;
  }

  if (req.method === "PATCH") {
    try {
      const body = getJsonBody<UpdateBody>(req);
      if (!body.expiresPreset || !isExpirePreset(body.expiresPreset)) {
        sendError(res, "过期时间参数错误", 422);
        return;
      }
      await repo.update(id, { expiresAt: calcExpiresAt(body.expiresPreset) });
      sendSuccess(res, { updated: true }, "过期时间已更新");
      return;
    } catch (err) {
      sendError(res, err instanceof Error ? err.message : "更新失败", 500);
      return;
    }
  }

  try {
    await deleteBlobObject(record.blobPathname || record.blobUrl);
    await repo.markDeleted(id);
    sendSuccess(res, { deleted: true }, "文件已删除");
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "删除失败", 500);
  }
}
