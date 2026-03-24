import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isAdminRequest } from "../../server/core/auth.js";
import { allowMethods, sendError, sendSuccess } from "../../server/core/http.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["GET"])) return;
  if (!isAdminRequest(req)) {
    sendError(res, "未登录", 401);
    return;
  }
  sendSuccess(res, { isAuthed: true });
}
