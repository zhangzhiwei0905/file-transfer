# Vercel Function Runtime Guidelines

> Concrete rules for the `api/*` functions in this repo. Learned while making
> large-file download work.

---

## Serverless (Node) functions: ~4.5 MB body limit

Vercel **Serverless Functions** cap both request and response bodies at ~4.5 MB.
A handler that reads a whole file and returns it (`Buffer.from(await res.arrayBuffer())`
then `res.send(buffer)`) **fails for anything larger than ~4.5 MB**.

- File **content** that can exceed 4.5 MB must not pass through a Serverless
  Function buffered. Use one of:
  - an **Edge Function** that streams (`return new Response(upstream.body, …)`), or
  - a redirect to the object's own URL.
- `api/file-download.ts` is an Edge Function for this reason. Do not convert it
  back to a Node handler.
- Upload avoids the limit by going **client → Vercel Blob directly**
  (`@vercel/blob/client` `upload()` + `/api/upload/token`). Keep it that way.

## Edge Functions: what they may and may not import

An Edge Function (`export const config = { runtime: "edge" }`) runs on the Web
runtime, not Node. In `api/file-download.ts`:

- **No `node:*`**. No `node:crypto`, `node:fs`, `node:buffer`, `Buffer`.
  - HMAC etc. → Web Crypto (`crypto.subtle`). See `server/core/token-edge.ts`
    (`verifyDownloadTokenEdge`), which mirrors `server/core/token.ts` byte-for-byte
    so the Node signer and Edge verifier interoperate.
- **Do not import a module that transitively pulls in `node:*`.**
  - `server/repositories/metadata/index.ts` → `mock.repository.ts` imports
    `node:fs`. Importing `getMetadataRepository()` into an Edge Function breaks
    the build. The Edge download handler reads the row via **Supabase REST**
    (`GET {SUPABASE_URL}/rest/v1/file_records?...` with `apikey` +
    `Authorization: Bearer <service_role_key>`) instead.
  - Safe to import from Edge: `server/core/download.ts` (zero imports),
    `server/core/validators.ts` (type-only import), `server/config/env.ts`
    (only `process.env` reads).
- `process.env.*` **is** available in Edge Functions on Vercel (all project env
  vars, not just `VITE_`/`NEXT_PUBLIC_`).

## Metadata mode

- `METADATA_MODE=mock` writes to `/tmp` — per-instance, not shared across Vercel
  invocations. It is **local-dev only**. Any deployed environment and the Edge
  download path require `METADATA_MODE=db` + `SUPABASE_URL` +
  `SUPABASE_SERVICE_ROLE_KEY`.

## Download filename encoding (don't regress)

- `server/core/download.ts` `buildAttachmentDisposition` returns
  `attachment; filename="<ascii-fallback>"; filename*=UTF-8''<pct-encoded>`.
- ASCII fallback strips `" \ CR LF` and non-ASCII → `_`.
- RFC 5987 part: `encodeURIComponent` then also percent-escape `' ( ) *`.
- Never use the deprecated global `escape()`.
- Covered by `server/core/download.test.ts` — keep those cases green.
- The Blob object key (`${id}/${encodeURIComponent(name)}`) is opaque; the
  downloaded filename comes only from the DB `file_name` + this header.

## Routes

- One route per concern. The frontend calls the **flat** routes:
  `/api/files` (list/create), `/api/file?id=` (get/patch/delete),
  `/api/file-verify?id=`, `/api/file-download?id=`, `/api/auth/*`,
  `/api/upload/token`. Do not re-introduce `api/files/[id]*` duplicates.
- Text sharing mirrors the file routes flat-style: `/api/texts` (list/create),
  `/api/text?id=` (get/patch/delete), `/api/text-verify?id=`,
  `/api/text-content?id=`. Text content is capped at 100k chars, so it stays on
  the **Node runtime** (JSON via `sendSuccess`) — no Edge streaming, no Blob.

## Local dev: vercel dev does not serve Vite assets

- Running only `vercel dev` and opening its port shows a blank page: asset
  requests like `/src/main.tsx` fall through the `/(.*)` → `/index.html`
  rewrite and come back as `text/html` (React never mounts).
- Use the documented two-process flow instead: `npm run dev:api`
  (vercel dev :3000) **plus** `npm run dev` (Vite :5173, which proxies
  `/api` → :3000). Browse `http://localhost:5173`.
- The download/extraction "token" (`server/core/token.ts`) is an id-scoped
  HMAC — it is record-type-agnostic and is reused by text-verify/text-content.

## Testing

- `npm run test` (Vitest, node env). Pure logic in `server/core/*` and
  `src/utils/*` must have unit tests. Handlers are verified on preview deploys
  (Edge streaming can't be exercised by `vercel dev`).
