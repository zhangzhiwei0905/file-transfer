# Design — 改进现有文件传输实现

## 现有结构（不变部分）

```
api/
  auth/{login,logout,me}.ts        管理员会话
  upload/token.ts                  Blob 客户端直传 token 签发（node）
  files/index.ts                   GET 列表(需管理员) / POST 建记录(需管理员)
  file.ts                          GET(详情) / PATCH(改过期,管理员) / DELETE(删,管理员)
  file-verify.ts                   POST 提取码校验 → 下载 token
  file-download.ts        ← 本次改 Edge 流式
  files/[id].ts / files/[id]/*     ← 本次删除（重复、未被前端使用）
server/
  config/env.ts                    环境变量集中读取
  core/{auth,token,hash,http,params,url,validators,download,file-view}.ts
  repositories/metadata/{index,mock,db,types}.ts   mock=/tmp（本地）, db=Supabase
  supabase/client.ts
  blob/blob.service.ts             del()
src/  (Vite React SPA，页面/组件/服务，本次不动结构)
```

前端调用面（保持）：`/api/files`、`/api/file?id=`、`/api/file-verify?id=`、`/api/file-download?id=`、`/api/auth/*`、`/api/upload/token`。

## 变更 1：`api/file-download.ts` → Edge 流式代理

### 运行时约束

Edge 运行时：无 `node:*`（`crypto`/`fs`/`buffer`）、无 `@vercel/node` 的 `req/res`。用 Web 标准 `Request`/`Response`。

### 关键取舍

- **不 import `server/core/token.ts`**（它 `import crypto from "node:crypto"`）。新增 `server/core/token-edge.ts`，用 `crypto.subtle` 实现 `verifyDownloadTokenEdge(token, expectedFileId): Promise<boolean>`，签名算法与 node 版一致（HMAC-SHA256(body, DOWNLOAD_TOKEN_SECRET) → hex），使 `file-verify.ts`（node，签发）与下载（edge，校验）互通。
- **不 import `getMetadataRepository()`**（它 import mock 仓储 → `node:fs`）。下载函数内用 `fetch` 直连 Supabase REST 读单条记录：
  ```
  GET ${SUPABASE_URL}/rest/v1/file_records?id=eq.${id}&select=*&limit=1
  headers: apikey / Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY} / Accept: application/json
  ```
  解析首行 → 映射蛇形字段到所需的 `{ blobUrl, mimeType, fileName, expiresAt, deletedAt, extractionCodeHash }`。
- **共享的纯函数可安全 import**：`server/core/download.ts`（`buildAttachmentDisposition`，无依赖）、`server/core/validators.ts`（`calcFileStatus`，无依赖）。确认这两个文件不 import 任何 `node:*`（当前如此）。

### 处理流程

```
export const config = { runtime: "edge" };
export default async function handler(req: Request): Promise<Response>

1. 仅允许 GET，否则 405
2. 取 url.searchParams "id"；缺 → 422
3. Supabase REST 读记录；无 / deleted_at → 404
4. calcFileStatus(expiresAt, deletedAt) === "expired" → 410
5. 若 extraction_code_hash 存在：
     token = searchParams "token"；!token || !(await verifyDownloadTokenEdge(token, id)) → 403
6. upstream = await fetch(record.blob_url)
   !upstream.ok || !upstream.body → 502
7. headers:
     Content-Type = record.mime_type || "application/octet-stream"
     Content-Disposition = buildAttachmentDisposition(record.file_name)
     Cache-Control = "no-store"
     若 upstream.headers.get("content-length") → 透传
8. return new Response(upstream.body, { status: 200, headers })
```

错误响应体沿用现有 JSON 形状 `{ success:false, message }`（edge 里手写，不引 `server/core/http.ts`，它依赖 `@vercel/node` 类型；仅类型依赖，运行时无害，但为干净起见 edge 内联一个 `err(message, status)`）。

### `server/core/token-edge.ts`

```ts
async function hmacHex(body: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyDownloadTokenEdge(token: string, expectedFileId: string): Promise<boolean> {
  try {
    const [body, signature] = token.split(".");
    if (!body || !signature) return false;
    const expected = await hmacHex(body, DOWNLOAD_TOKEN_SECRET);
    if (!timingSafeEqualHex(expected, signature)) return false;      // 长度相等再逐字符异或累加
    const payload = JSON.parse(atob(body.replace(/-/g,"+").replace(/_/g,"/"))) as { fileId:string; exp:number };
    if (payload.fileId !== expectedFileId) return false;
    if (payload.exp < Math.floor(Date.now()/1000)) return false;
    return true;
  } catch { return false; }
}
```
密钥读取：`process.env.DOWNLOAD_TOKEN_SECRET`（Edge 支持 `process.env` 静态访问）。base64url 解码注意 padding。

## 变更 2：删除重复路由

`git rm` 掉：
- `api/files/[id].ts`
- `api/files/[id]/download.ts`
- `api/files/[id]/verify.ts`
（`api/files/[id]/` 目录随之空）

保留 `api/files/index.ts`。核对：`git grep -n "files/\[id\]\|/api/files/"` 前端无引用（前端用 `/api/file?id=` 和 `/api/files`）。`vercel.json` 无需改（rewrites 是通配）。

## 变更 3：`server/core/download.ts` 清理

```ts
function encodeRFC5987(str: string): string {
  return encodeURIComponent(str)
    // encodeURIComponent 不转义 ! ' ( ) * ；RFC 5987 attr-char 允许 ! # $ & + - . ^ _ ` | ~
    // 需要补转义的是 ' ( ) *
    .replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
```
`toAsciiFilename` 保留（已过滤 `\r \n "`，再加过滤 `\`）：`input.replace(/[\r\n"\\]/g, "_").replace(/[^\x20-\x7E]/g, "_") || "download"`。
`buildAttachmentDisposition` 签名与返回格式不变，node 与 edge 均 import 此文件。

## 变更 4：其它小修

| 文件 | 改动 |
|---|---|
| `server/core/token.ts` `verifyDownloadToken` | 整个 body 用 try/catch，`catch → return false` |
| `server/core/auth.ts` `verifyAdminSessionToken` | `maxAgeMs = 1000*60*60*24*7` |
| `api/auth/login.ts` | `setCookie(res, ADMIN_SESSION_COOKIE, token, 60*60*24*7)` |
| `src/pages/UploadPage.tsx` | 删 `sanitizeFileName`；`const path = \`${id}/${encodeURIComponent(file.name)}\``；`clientPayload` 不变 |
| `server/config/env.ts` | `maxFileSizeMb` 默认 `100` |

## 变更 5：测试基建

- `npm i -D vitest`
- `vitest.config.ts`：`test.environment = "node"`，`include: ["**/*.test.ts"]`
- 测试文件放各源文件旁：`server/core/download.test.ts`、`server/core/token.test.ts`、`server/core/token-edge.test.ts`、`server/core/hash.test.ts`、`server/core/validators.test.ts`、`src/utils/format.test.ts`
- `token-edge.test.ts` 在 node 20+ 下 `crypto.subtle` / `atob` 均可用，可直接跑；交叉断言：node `createDownloadToken` 产出的 token 能被 `verifyDownloadTokenEdge` 通过。
- `tsconfig.json` `include` 增加测试；或给测试单独 tsconfig。简单起见在根 `include` 加 `"**/*.test.ts"` 并把 `vitest/globals` 加入 `types`（或测试内显式 import from `vitest`）。用显式 import，避免动 types。
- `package.json` scripts：`"test": "vitest run"`, `"test:watch": "vitest"`, 保留 `"typecheck": "tsc --noEmit"`

## 数据 / 契约影响

- `file_records` 表结构不变。
- 下载 token 格式不变（node 签发、edge 校验共用同一 HMAC 定义）。
- 前端调用的 URL、请求/响应 JSON 形状不变。
- Blob pathname 从 `${id}/${sanitizeFileName(name)}` 变为 `${id}/${encodeURIComponent(name)}`——只影响新上传对象在 Blob 里的 key，不影响下载（下载名来自 DB + `Content-Disposition`）；已存在对象不受影响。

## 风险 / 回滚

- Edge 下载依赖 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` 在运行时可读（已配）。若 Supabase REST 读取形状与预期不符，回退：保留旧 `file-download.ts` 为 `file-download-legacy.ts` 一版做对照（实现完成验证通过后删）。
- 回滚 = `git revert` 对应提交；表和线上数据无破坏性变更。
- 本地 `vercel dev` 对 Edge 函数支持有限，Edge 下载以预览部署验收。

## 测试策略

- **单元**（Vitest，见变更 5 用例清单）。
- **构建**：`npm run build` + `npx tsc --noEmit` 通过（含 edge 函数类型）。
- **手动/预览部署**：AC 里的 4 条手动项（大文件完整性、中文名一致、提取码 403/放行、>100MB 拦截）。
