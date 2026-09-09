# Design: 文本粘贴分享

## 总体

复用文件传输的既有模式（提取码哈希、过期预设、下载 token、flat 路由、AdminGate），
新增一条独立的 `text_records` 数据链路。文本内容直接存 Supabase（≤100KB，远低于
Serverless 4.5MB 响应上限），不经过 Vercel Blob，不需要 Edge 流式传输。

## 数据模型

`supabase/schema.sql` 追加：

```sql
create table if not exists public.text_records (
  id text primary key,
  content text not null,
  char_count bigint not null,
  uploaded_at timestamptz not null,
  expires_at timestamptz null,
  extraction_code_hash text null,
  extraction_code_salt text null,
  deleted_at timestamptz null
);
```

与 `file_records` 字段风格一致；`char_count` 对应文件的 `file_size`。

## 后端结构（镜像 metadata 仓储）

- `server/repositories/text/types.ts` — `TextRecord` / `TextRepository`
- `server/repositories/text/db.repository.ts` — Supabase 实现（snake_case 行映射）
- `server/repositories/text/mock.repository.ts` — /tmp JSON 实现（仅本地 dev）
- `server/repositories/text/index.ts` — 按 `env.metadataMode` 选择
- `server/core/text-view.ts` — `toTextView(record)`：对外视图，绝不含 content / hash / salt
- `server/core/validators.ts` — 新增 `MAX_TEXT_LENGTH = 100_000` 与 `validateTextContent()`

## API（flat 路由，与文件对称）

| 路由 | 方法 | 权限 | 行为 |
|---|---|---|---|
| `/api/texts` | GET | 管理员 | 列出未删除文本（含 shareLink） |
| `/api/texts` | POST | 管理员 | 创建：`{content, expiresPreset, extractionCode?}` → `{id, shareLink}` |
| `/api/text?id=` | GET | 公开 | 文本元信息（不含内容） |
| `/api/text?id=` | PATCH | 管理员 | 修改过期时间 |
| `/api/text?id=` | DELETE | 管理员 | 软删除（无 Blob 需清理） |
| `/api/text-verify?id=` | POST | 公开 | 验证提取码 → `downloadToken`（复用 `createDownloadToken`，token 本身 id 作用域，无文件/文本之分） |
| `/api/text-content?id=&token=` | GET | 公开 | 返回 `sendSuccess({content})`；有提取码则必须带有效 token |

全部 Node runtime（内容 ≤100KB，无需 Edge）。

## 前端结构

- `src/types/text.ts` — `TextRecordView` / `TextListItem`
- `src/types/api.ts` — 追加 `CreateTextPayload` / `CreateTextResult` / `TextDetailResult` /
  `ListTextsResult` 等
- `src/utils/url.ts` — `buildTextPageUrl(id)`
- `src/pages/TextPage.tsx` — `/text`，AdminGate 包裹：textarea + 过期 + 提取码 → 结果卡片（ID + 链接 + 复制）
- `src/pages/TextViewPage.tsx` — `/text/:id`，公开：元信息 → （提取码验证）→ `<pre>` 展示 + 复制按钮
- `src/app/router.tsx` — 注册两条路由
- `src/pages/HomePage.tsx` — 增加「分享文本」入口
- `src/pages/AdminPage.tsx` — 增加「文本管理」卡片：列表、复制链接、改过期、删除

## 权衡与兼容

- **复用下载 token**：`createDownloadToken(fileId)` 的 payload 就是 `{fileId, exp}` 的 HMAC
  签名，与记录类型无关；文本直接复用，避免再造一套签名。
- **不并入 file_records**：字段差异大（无 blob 列），混表要加 type 判别，两套仓储更清晰。
- **textarea maxlength=100000 + 后端双重校验**：前端防呆，后端兜底。
- **`text/plain` 直出 vs JSON**：选 JSON（`sendSuccess`），与全站响应结构一致，前端零适配。

## 回滚

纯新增路由/表/页面，不改文件链路；回滚 = revert 提交 + （可选）drop table `text_records`。
