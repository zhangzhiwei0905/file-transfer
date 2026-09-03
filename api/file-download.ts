import { buildAttachmentDisposition } from "../server/core/download.js";
import { verifyDownloadTokenEdge } from "../server/core/token-edge.js";
import { calcFileStatus } from "../server/core/validators.js";

// Edge 运行时：突破 Serverless Function ~4.5MB 响应体上限，
// 把 Blob 内容以流的形式直接透传给客户端，不在函数里缓冲整个文件。
export const config = { runtime: "edge" };

type FileRecordRow = {
  blob_url: string;
  file_name: string;
  mime_type: string | null;
  expires_at: string | null;
  deleted_at: string | null;
  extraction_code_hash: string | null;
};

function err(message: string, status: number): Response {
  return new Response(JSON.stringify({ success: false, message }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

async function readRecord(id: string): Promise<FileRecordRow | null> {
  const baseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) {
    throw new Error("下载服务未配置：需要 METADATA_MODE=db 且设置 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  }

  const endpoint =
    `${baseUrl.replace(/\/$/, "")}/rest/v1/file_records` +
    `?id=eq.${encodeURIComponent(id)}` +
    `&select=blob_url,file_name,mime_type,expires_at,deleted_at,extraction_code_hash` +
    `&limit=1`;

  const response = await fetch(endpoint, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`元数据查询失败: ${response.status}`);
  }

  const rows = (await response.json()) as FileRecordRow[];
  return rows[0] ?? null;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "GET") {
    return err("请求方法不支持", 405);
  }

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return err("文件 ID 缺失", 422);
  }

  let record: FileRecordRow | null;
  try {
    record = await readRecord(id);
  } catch (error) {
    return err(error instanceof Error ? error.message : "元数据查询失败", 500);
  }

  if (!record || record.deleted_at) {
    return err("文件不存在", 404);
  }

  if (calcFileStatus(record.expires_at, record.deleted_at) === "expired") {
    return err("文件已过期", 410);
  }

  if (record.extraction_code_hash) {
    const token = url.searchParams.get("token");
    if (!token || !(await verifyDownloadTokenEdge(token, id))) {
      return err("请先完成提取码验证", 403);
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(record.blob_url);
  } catch {
    return err("文件下载失败", 502);
  }
  if (!upstream.ok || !upstream.body) {
    return err("文件下载失败", 502);
  }

  const headers = new Headers();
  headers.set("Content-Type", record.mime_type || "application/octet-stream");
  headers.set("Content-Disposition", buildAttachmentDisposition(record.file_name));
  headers.set("Cache-Control", "no-store");
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    headers.set("Content-Length", contentLength);
  }

  return new Response(upstream.body, { status: 200, headers });
}
