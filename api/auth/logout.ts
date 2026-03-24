import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ADMIN_SESSION_COOKIE } from "../../server/core/auth.js";
import { allowMethods, clearCookie, sendSuccess } from "../../server/core/http.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ["POST"])) return;
  clearCookie(res, ADMIN_SESSION_COOKIE);
  sendSuccess(res, { ok: true }, "已退出");
}
