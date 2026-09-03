# 轻传（file-transfer）

一个可部署到 Vercel 的个人文件传输工具 MVP。  
目标场景：个人电脑上传，公司电脑通过网页下载。

## 技术栈

- Vite + React + TypeScript
- Tailwind CSS
- Vercel Functions (`/api/*`)，其中下载接口 `/api/file-download` 为 **Edge Function 流式代理**（突破 Serverless ~4.5MB 响应体上限，支持大文件下载）
- Vercel Blob（文件对象存储，客户端直传）
- 元数据仓储双模式：
  - `db`：Supabase，**跨设备取件必须用这个**（推荐、生产用）
  - `mock`：元数据写 `/tmp`，仅单机本地开发；Vercel 多实例不共享，换设备会读不到
- 单文件大小上限默认 100MB（`MAX_FILE_SIZE_MB` / `VITE_MAX_FILE_SIZE_MB`）

## 功能

- 上传（管理员口令保护）
  - 拖拽/点击上传
  - 上传进度
  - 可选提取码
  - 可选过期时间（1/7/30 天、永不过期）
- 下载
  - `/download/:id`
  - 若有提取码，先验证再下载
  - 文件状态校验（不存在/过期）
- 管理
  - 查看文件列表
  - 复制下载链接
  - 修改过期时间
  - 删除文件（同时删除 Blob 对象）

## 本地开发

1. 安装依赖

```bash
npm install
```

2. 配置环境变量

```bash
cp .env.example .env
```

3. 启动 API（终端 1）

```bash
npm run dev:api
```

4. 启动前端（终端 2）

```bash
npm run dev
```

5. 打开 `http://localhost:5173`

> 本地要验证下载（含 Edge 流式下载），`.env` 需用 `METADATA_MODE=db` 并填好 Supabase 变量；
> `mock` 模式下 `/api/file-download` 会返回未配置错误。

## 测试

```bash
npm run test        # 单元测试（Vitest）：文件名编码、下载 token、提取码哈希、过期计算等
npm run typecheck   # tsc --noEmit
```

## 环境变量说明

- `ADMIN_UPLOAD_PASSWORD`：管理员上传口令
- `ADMIN_SESSION_SECRET`：管理员会话签名密钥
- `DOWNLOAD_TOKEN_SECRET`：下载授权 token 签名密钥
- `MAX_FILE_SIZE_MB`：服务端上传文件大小限制（默认 100）
- `VITE_MAX_FILE_SIZE_MB`：前端显示 / 拦截限制（默认 100）
- `METADATA_MODE`：`mock` 或 `db`；跨设备取件必须 `db`
- `SUPABASE_URL`：Supabase 项目 URL（`db` 模式必填，Edge 下载接口也依赖）
- `SUPABASE_SERVICE_ROLE_KEY`：Supabase 服务端密钥（`db` 模式必填，Edge 下载接口也依赖）
- `BLOB_READ_WRITE_TOKEN`：Vercel Blob 读写 token（部署到 Vercel 时配置）

## 元数据与 Blob 的边界

- Blob 只负责保存“文件内容”。
- 元数据（文件名、提取码哈希、过期时间、删除状态）由仓储层管理。
- 下载走 `/api/file-download`（Edge）：校验状态/提取码 token 后，从 Blob 拉流直接透传，
  文件名通过 `Content-Disposition: filename*=UTF-8''...` 保证中文/空格/符号不乱码，内容不做任何转码。
- `.env.example` 默认 `METADATA_MODE=mock` 只为本地能跑起来；真实使用请改 `db`。

## 安全设计（基础版）

- 管理接口需要管理员 Cookie（HttpOnly + Secure）
- 提取码只保存哈希和 salt，不存明文
- 下载前校验文件状态与提取码 token
- 读写 Blob 不向浏览器暴露长期敏感 token

## MVP 局限

- `mock` 元数据在 Serverless 多实例环境下不具备强一致性
- 无真正用户系统、无细粒度权限管理
- 无限流/审计日志（仅预留可扩展点）

## 生产模式（Supabase）

项目已经内置 Supabase 元数据仓储。你只需要：

1. 在 Supabase 建表（见 `supabase/schema.sql`）
2. 配置 `SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY`
3. 将 `METADATA_MODE` 改为 `db`

这样上传后的文件元数据就会可靠持久化，线上搜索、管理、删除才能稳定可用。

详细部署见 [DEPLOYMENT.md](./DEPLOYMENT.md)。
