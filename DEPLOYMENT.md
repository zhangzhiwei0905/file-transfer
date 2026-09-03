# 部署文档（Vercel）

## 1. 配置环境变量

在本地 `.env` 或 Vercel Project Settings -> Environment Variables 配置：

- `ADMIN_UPLOAD_PASSWORD`
- `ADMIN_SESSION_SECRET`
- `DOWNLOAD_TOKEN_SECRET`
- `MAX_FILE_SIZE_MB`（默认 100）
- `VITE_MAX_FILE_SIZE_MB`（默认 100）
- `METADATA_MODE`：**部署到 Vercel 必须 `db`**（`mock` 写 `/tmp`，多实例不共享，跨设备取件会失败）
- `SUPABASE_URL`（`db` 模式必填，Edge 下载接口也依赖）
- `SUPABASE_SERVICE_ROLE_KEY`（`db` 模式必填，Edge 下载接口也依赖）
- `BLOB_READ_WRITE_TOKEN`

建议：

- 密钥长度至少 32 字符
- 本地与线上使用不同密钥

## 2. 接入 Vercel Blob

1. 在 Vercel 控制台创建 Blob 存储
2. 将 `BLOB_READ_WRITE_TOKEN` 写入项目环境变量
3. 重新部署

说明：

- 上传采用客户端直传 Blob（通过 `/api/upload/token` 动态签发）
- 下载走 `/api/file-download`（Edge Function 流式代理）：从 Blob 拉流直接透传，突破 Serverless ~4.5MB 响应体上限，支持大文件；文件名用 RFC 5987 `Content-Disposition` 保证不乱码
- 文件删除通过服务端接口调用 Blob 删除

## 3. 本地开发运行

终端 1：

```bash
npm run dev:api
```

终端 2：

```bash
npm run dev
```

访问 `http://localhost:5173`。

## 4. 部署到 Vercel

1. 推送代码到 Git 仓库
2. 在 Vercel 导入该仓库
3. Framework Preset 选择 `Vite`
4. 配置上文环境变量
5. 点击 Deploy

部署成功后：

- 首页：`/`
- 上传页：`/upload`
- 下载页：`/download`、`/download/:id`
- 管理页：`/admin`

## 5. 接入 Supabase 保存元数据

当前仓储抽象位于：

- `server/repositories/metadata/types.ts`
- `server/repositories/metadata/index.ts`
- `server/repositories/metadata/db.repository.ts`

接入步骤：

1. 在 Supabase SQL Editor 执行 `supabase/schema.sql`
2. 在 Vercel 环境变量中配置：
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `METADATA_MODE=db`
3. 重新部署
4. 验证上传、搜索、下载、管理、删除链路

## 6. 重要限制说明

- 仅使用 Blob 不能替代元数据数据库管理能力
- `mock` 模式在无状态 Serverless 环境下无法保证持久化与一致性
- 生产场景务必接入数据库并补充限流与审计能力
