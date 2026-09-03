import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken, verifyAdminPassword } from "../../server/core/auth.js";
import { allowMethods, getJsonBody, sendError, sendSuccess, setCookie } from "../../server/core/http.js";
import { assertCriticalEnv } from "../../server/config/env.js";

type LoginBody = {
  password?: string;
};

export default function handler(req: VercelRequest, res: VercelResponse) {
  try {
    assertCriticalEnv();
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "服务端环境变量缺失", 500);
    return;
  }

  if (!allowMethods(req, res, ["POST"])) return;

  try {
    const body = getJsonBody<LoginBody>(req);
    if (!body.password) {
      sendError(res, "请输入口令", 422);
      return;
    }

    if (!verifyAdminPassword(body.password)) {
      sendError(res, "口令错误", 401);
      return;
    }

    const token = createAdminSessionToken();
    setCookie(res, ADMIN_SESSION_COOKIE, token, 60 * 60 * 24 * 7);
    sendSuccess(res, { isAuthed: true }, "登录成功");
  } catch (err) {
    sendError(res, err instanceof Error ? err.message : "登录失败", 500);
  }
}
