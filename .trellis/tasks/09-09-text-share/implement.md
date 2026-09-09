# Implement: 文本粘贴分享

执行顺序（每步后可独立验证）：

## 1. 后端数据层
- [x] `supabase/schema.sql` 追加 `text_records` 表 + 索引
- [x] `server/repositories/text/types.ts`（TextRecord / TextRepository）
- [x] `server/repositories/text/db.repository.ts` + `mock.repository.ts` + `index.ts`
- 验证：`npm run typecheck` ✅

## 2. 后端核心与 API
- [x] `server/core/validators.ts` 新增 `MAX_TEXT_LENGTH` / `validateTextContent()`（+ 单测）
- [x] `server/core/text-view.ts`（toTextView，不含内容）（+ 单测）
- [x] `server/core/id.ts` 服务端 ID 生成（+ 单测）
- [x] `api/texts/index.ts`（GET 列表 / POST 创建，管理员）
- [x] `api/text.ts`（GET 详情 / PATCH 过期 / DELETE 删除）
- [x] `api/text-verify.ts`（POST 验证提取码 → downloadToken）
- [x] `api/text-content.ts`（GET 内容，提取码文本需 token）
- 验证：`npm run typecheck && npm run test` ✅（44 tests）

## 3. 前端
- [x] `src/types/text.ts` + `src/types/api.ts` 追加类型
- [x] `src/utils/url.ts` 追加 `buildTextPageUrl`
- [x] `src/pages/TextPage.tsx`（/text，AdminGate，textarea 上传 + 从剪贴板粘贴）
- [x] `src/pages/TextViewPage.tsx`（/text/:id，公开查看 + 复制）
- [x] `src/app/router.tsx` 注册路由；`HomePage` 加「分享文本」入口；导航栏加「文本」
- [x] `AdminPage` 增加「文本管理」卡片（列表/复制链接/改过期/删除）
- 验证：`npm run typecheck && npm run build` ✅

## 4. 收尾
- [x] 全量 `npm run typecheck && npm run test && npm run build` ✅
- [x] `vercel dev` + Vite 双进程下 curl 18 项 API 断言 + 浏览器端到端 UI 验证 ✅
- [x] 质量自查（Edge 依赖、flat 路由、token 复用一致性）✅
- [x] spec 更新：vercel-runtime-guidelines.md（文本路由 + vercel dev 本地开发坑）✅
- [ ] 提交计划确认（等待用户）

## 回滚点

每节独立成 commit 候选；任一节失败可直接 revert 该节文件。
