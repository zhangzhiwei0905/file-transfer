# Implement — 改进现有文件传输实现

前置：`npm install`（当前无 node_modules）。每步后跑校验；`[gate]` 处人工确认。

## 阶段 0：准备

- [ ] `npm install`
- [ ] 基线校验：`npm run build`、`npx tsc --noEmit` 通过（确认改动前是绿的）
- [ ] `npm i -D vitest`
- [ ] `vitest.config.ts`（node 环境，`include: ["**/*.test.ts"]`）
- [ ] `package.json` scripts 加 `test` / `test:watch`
- **校验**：`npx vitest run`（0 测试也应正常退出）

## 阶段 1：纯函数清理 + 测试（TDD）

- [ ] `server/core/download.test.ts`：写用例（中文+空格+括号、含 `"` 与 `\`、`😀 文件.png`、纯 ASCII、空串、300 字符）
- [ ] 改 `server/core/download.ts`：`encodeRFC5987` 去 `escape()`；`toAsciiFilename` 追加过滤 `\`。跑到测试全绿
- [ ] `server/core/validators.test.ts` + 无需改源
- [ ] `src/utils/format.test.ts` + 无需改源
- [ ] `server/core/hash.test.ts` + 无需改源
- **校验**：`npx vitest run`

## 阶段 2：下载 token 的 Edge 版

- [ ] `server/core/token-edge.ts`：`verifyDownloadTokenEdge`（`crypto.subtle` HMAC-SHA256 + 常量时间 hex 比较 + base64url 解码 + try/catch）
- [ ] `server/core/token.test.ts`：node 版正/负用例 + `verifyDownloadToken` 加 try/catch 后畸形输入返回 false
- [ ] 改 `server/core/token.ts`：`verifyDownloadToken` body 包 try/catch
- [ ] `server/core/token-edge.test.ts`：`createDownloadToken`（node 签发）→ `verifyDownloadTokenEdge` 通过；改签名/过期/fileId 不符/畸形 → false
- **校验**：`npx vitest run`

## 阶段 3：`api/file-download.ts` 改 Edge

- [ ] 重写为 `export const config = { runtime: "edge" }` + `export default async (req: Request): Promise<Response>`
  - 内联 `err(message, status)` 返回 `{ success:false, message }` JSON
  - Supabase REST 读记录（`fetch` + apikey/Authorization header）
  - 复用 `buildAttachmentDisposition`、`calcFileStatus`、`verifyDownloadTokenEdge`
  - `return new Response(upstream.body, { status:200, headers })` 流式
  - 无 `node:` import、无 `arrayBuffer()` 全量缓冲
- [ ] 确认 `server/core/download.ts`、`server/core/validators.ts` 不 import `node:*`（现状 OK，改完复核）
- **校验**：`npx tsc --noEmit`（Edge 函数类型通过）；`npm run build`
- **[gate]**：审查 diff——edge 约束满足、错误码 404/410/403/502 齐全

## 阶段 4：删除重复路由

- [ ] `git rm api/files/[id].ts api/files/[id]/download.ts api/files/[id]/verify.ts`
- [ ] `git grep -n "files/\[id\]"` → 无残留引用
- [ ] 通读 `src/` 确认下载/详情/删除/改过期都走 `/api/file?id=` 与 `/api/files`
- **校验**：`npm run build`、`npx tsc --noEmit`

## 阶段 5：其它小修

- [ ] `server/core/auth.ts`：`maxAgeMs` → 7 天
- [ ] `api/auth/login.ts`：cookie maxAge → `60*60*24*7`
- [ ] `src/pages/UploadPage.tsx`：删 `sanitizeFileName`，`path = \`${id}/${encodeURIComponent(file.name)}\``
- [ ] `server/config/env.ts`：`maxFileSizeMb` 默认 `100`
- **校验**：`npm run build`、`npx tsc --noEmit`、`npx vitest run`

## 阶段 6：配置与文档

- [ ] `.env.example`：`MAX_FILE_SIZE_MB=100`、`VITE_MAX_FILE_SIZE_MB=100`；注释强调 `METADATA_MODE=db` 为跨设备必需
- [ ] `README.md` / `DEPLOYMENT.md`：大小 100MB；`db` 模式必需说明；下载改为「Edge 流式代理」；`npm run test` 说明
- [ ] 复核 `src/pages/UploadPage.tsx` 文案里的 “最大 {maxFileSizeMb}MB” 随 `VITE_MAX_FILE_SIZE_MB` 生效
- **校验**：全量 `npm run build` + `npx tsc --noEmit` + `npx vitest run` + `npm run lint`（若有）

## 阶段 7：验收 + 收尾

- [ ] 跑 `prd.md` Acceptance Criteria 自动项（build/tsc/test/grep）
- [ ] `trellis-check`
- [ ] `trellis-update-spec`（把「Vercel Serverless 4.5MB 响应上限 → 大文件必须 Edge 流式」「Edge 函数不能 import node:* / 写 fs 的模块」等写进 `.trellis/spec/backend`）
- [ ] 提交（Phase 3.4）
- **[gate]**：预览部署，手动 4 项（≥20MB 文件 shasum 一致、`测试 报告(v2).tar.gz` 名一致、提取码 403/放行、>100MB 前端拦截）

## 回滚点

- 每阶段 checkpoint 提交；失败 `git reset` 到上一 checkpoint。
- 阶段 3 若 Supabase REST 形状不符：临时保 `file-download-legacy.ts` 对照，验证后删。
- 线上问题：`git revert` 对应提交；无 DB 破坏性变更。

## 校验命令

```bash
npm install
npm run build         # vite 构建
npx tsc --noEmit      # 类型（含 api/server）
npx vitest run        # 单元测试
git grep -n "files/\[id\]"   # 应无输出
```
