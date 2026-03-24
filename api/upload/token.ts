import type { VercelRequest, VercelResponse } from "@vercel/node";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import { env } from "../../server/config/env.js";
import { isAdminRequest } from "../../server/core/auth.js";
import { allowMethods, getJsonBody, sendError } from "../../server/core/http.js";

type GenerateClientTokenBody = {
  type?: string;
  payload?: {
    pathname?: string;
    multipart?: boolean;
    clientPayload?: string | null;
  };
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["POST"])) return;

  try {
    if (!isAdminRequest(req)) {
      sendError(res, "未授权上传", 401);
      return;
    }

    const body = getJsonBody<GenerateClientTokenBody>(req);
    if (body.type !== "blob.generate-client-token" || !body.payload?.pathname) {
      sendError(res, "非法上传请求", 422);
      return;
    }

    const clientToken = await generateClientTokenFromReadWriteToken({
      token: process.env.BLOB_READ_WRITE_TOKEN,
      pathname: body.payload.pathname,
      maximumSizeInBytes: env.maxFileSizeMb * 1024 * 1024,
      validUntil: Date.now() + 1000 * 60 * 10,
      addRandomSuffix: false
    });

    res.status(200).json({
      type: "blob.generate-client-token",
      clientToken
    });
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "上传 token 生成失败", 400);
  }
}
