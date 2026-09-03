# 文件传输 Web 应用 —— 改进现有实现

## 背景

目录里已存在一份基本完整的实现（远程 `github.com/zhangzhiwei0905/file-transfer`，`main` 分支）：

- Vite + React + TypeScript SPA + Vercel Functions（`api/*`，`@vercel/node`）
- Vercel Blob 客户端直传（`@vercel/blob/client` `upload()` + `/api/upload/token` 签发 token）
- 元数据仓储抽象：`mock`（写 `/tmp`，仅本地）/ `db`（Supabase）
- 功能：管理员口令登录、单文件拖拽上传、上传进度、可选提取码（服务端 scrypt 哈希）、过期预设（1/7/30 天/永不）、管理页（最近文件快取 + 列表搜索 + 改过期 + 删除同步清 Blob）、下载页（提取码校验 → 下载 token）、UTF-8 文件名下载（RFC 5987 `Content-Disposition`）

用户已在 Vercel 用 `METADATA_MODE=db` + Supabase 跑通上传。本任务是**在现有代码上做针对性改进**，不重写。

## 目标

修掉会让「家里上传、公司内网下载」这一核心场景失败或劣化的问题，并补上回归测试。

## 改进需求

### R1 — 大文件下载改 Edge 流式代理（必须）

- 现状：`api/file-download.ts` 用 `Buffer.from(await upstream.arrayBuffer())` 把整个文件读进内存再 `res.send(buffer)`。Vercel Serverless Function 响应体上限约 4.5MB，100MB 文件下载必然失败。
- 改为：Edge Function（`export const config = { runtime: "edge" }`），`fetch(blobUrl)` 后把 `upstream.body`（Web ReadableStream）直接作为 `Response` body 串流回客户端，不缓冲整文件。
- Edge 运行时无 `node:crypto`、不能 import `node:fs`：
  - 下载 token 校验改用 Web Crypto（`crypto.subtle` HMAC-SHA256）。
  - 记录读取不走 `getMetadataRepository()`（它会连带 import 写 `node:fs` 的 mock 仓储），改为在该函数内直接用 Supabase REST（`GET {SUPABASE_URL}/rest/v1/file_records?id=eq.<id>&select=*`，带 `apikey` + `Authorization: Bearer <service_role_key>`）。
- 保留现有行为：文件不存在→404；已过期→410；需提取码但 token 缺失/非法→403；上游 Blob 拉取失败→502。
- 响应头：`Content-Type`（取记录 `mime_type`，回退 `application/octet-stream`）、`Content-Disposition`（复用 `buildAttachmentDisposition`）、`Cache-Control: no-store`；有上游 `content-length` 时透传。
- 不做任何内容转码。

### R2 — 删除重复 API 路由（必须）

- 前端只调用扁平路由：`/api/files`（index，GET 列表 / POST 建记录）、`/api/file?id=`（GET/PATCH/DELETE）、`/api/file-verify?id=`（POST）、`/api/file-download?id=`（GET）、`/api/auth/*`、`/api/upload/token`。
- `api/files/[id].ts`、`api/files/[id]/verify.ts`、`api/files/[id]/download.ts` 三个嵌套路由无人调用，且与扁平版逻辑重复（UTF-8 修复当初要改两处）。**删除整个 `api/files/[id]` 及 `api/files/[id].ts`**，只保留 `api/files/index.ts`。

### R3 — 补回归测试（必须）

引入 Vitest。至少覆盖：

- `server/core/download.ts` `buildAttachmentDisposition`：`测试 报告(v2).tar.gz`、含 `"` 与 `\` 的名、`😀 文件.png`、纯 ASCII、空串、超长名 → 断言输出含 `filename*=UTF-8''` 且百分号编码正确、`filename="..."` 内无裸引号/反斜杠/控制字符。
- `server/core/token.ts`：`createDownloadToken` → `verifyDownloadToken` 通过；改签名→false；过期→false；`fileId` 不匹配→false；畸形字符串→false（不抛异常）。
- 新的 Edge token 校验函数（Web Crypto 版）：与 Node 版对同一密钥/payload 结果一致（可交叉验证）。
- `server/core/hash.ts`：`hashExtractionCode` → `verifyExtractionCode` 通过；错码→false。
- `server/core/validators.ts`：`isExpirePreset`、`calcExpiresAt`（1d/7d/30d 偏移、never→null）、`calcFileStatus`（active/expired/deleted）。
- `src/utils/format.ts` `formatFileSize` 边界（B/KB/MB/GB）。

### R4 — 针对性小修（必须）

- `server/core/download.ts` `encodeRFC5987`：去掉废弃的全局 `escape()`，用显式 RFC 5987 编码（`encodeURIComponent` 后把 `!#$&+,/:;=?@[]` 之外仍需转义的 `'()*` 补成 `%XX`，大写）。行为对既有用例保持不变或更正确。
- `src/pages/UploadPage.tsx` `sanitizeFileName`：正则 `/[^\w.-一-龥]/g` 中 `.-一` 被当作字符区间，是 bug。改为不再自造清洗——blob pathname 用 `${id}/${encodeURIComponent(file.name)}`（或仅 `${id}`），真实文件名只存库，下载名由 `Content-Disposition` 决定。
- `verifyDownloadToken`：`JSON.parse(Buffer.from(body,'base64url')...)` 用 try/catch 包住，畸形输入返回 false 而非 500。
- 管理会话 cookie 有效期 `60*60*24` → `60*60*24*7`（`server/core/auth.ts` `verifyAdminSessionToken` 的 `maxAgeMs` 与 `api/auth/login.ts` `setCookie` 的 maxAge 同步改为 7 天）。

### R5 — 配置与文档（必须）

- `.env.example`、`README.md`、`DEPLOYMENT.md`：
  - `MAX_FILE_SIZE_MB` 与 `VITE_MAX_FILE_SIZE_MB` 默认值 `200` → `100`。
  - 明确写清：跨设备取件**必须** `METADATA_MODE=db` + Supabase，`mock` 仅本地开发用（`/tmp` 在 Vercel 多实例不共享）。
  - 下载说明更新为 Edge 流式代理。
- `package.json` 增加 `"test": "vitest run"`、`"test:watch": "vitest"`；`vitest` 加入 devDependencies。

## 明确不做

- 不改整体架构、不迁移到 Next.js、不迁移到 Neon。
- 不动 Supabase 仓储、上传直传流程、提取码/过期功能、前端页面结构与视觉。
- 不加多文件批量上传、不加 zip 打包、不加定时清理 Cron（过期项已在读取时按状态拦截）。
- `FileStatus` 里前端多出的 `"missing"` 态：留着不管（不影响运行），除非顺手。

## Acceptance Criteria

- [ ] `npm install` 后 `npm run build`（vite）、`npx tsc --noEmit`、`npm run test` 全部通过。
- [ ] `api/files/[id].ts` 及 `api/files/[id]/` 目录已删除；`git grep` 无对这些路径的引用；前端功能不受影响。
- [ ] `api/file-download.ts` 为 Edge 函数（`runtime: "edge"`），代码中无 `node:` import、无 `arrayBuffer()` 全量缓冲；下载时响应以流方式返回。
- [ ] 手动：部署后上传一个 ≥ 20MB 的文件（`db` 模式），在另一浏览器/网络打开下载链接，文件完整下载，`shasum -a 256` 与源文件一致。
- [ ] 手动：上传名为 `测试 报告(v2).tar.gz` 的文件，下载后保存文件名与原始完全一致（无 `_`、无乱码、无 `%` 转义残留）。
- [ ] 手动：给文件设提取码，未验证直接打开 `/api/file-download?id=<id>` 返回 403；验证得到 token 后带 token 可下载。
- [ ] 单元测试：`buildAttachmentDisposition` 全部乱码用例通过；下载 token 正/负用例通过；提取码哈希用例通过；过期计算用例通过。
- [ ] `.env.example` / README / DEPLOYMENT 中大小限制为 100MB，且写明 `db` 模式为跨设备必需。
- [ ] 上传超过 100MB 的文件被前端拦截并提示。

## Notes

- 当前工作区 = `origin/main` HEAD，另加未跟踪的 `.trellis/`、`.claude/`、`AGENTS.md`（规划产物，提交时按需处理）。
- 本地跑 `npm run dev:api`（`vercel dev`）需要 Vercel CLI 登录且项目已 link；无法本地验证 Edge 下载时，以线上部署验收为准。
