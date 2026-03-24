import { useEffect, useMemo, useState } from "react";
import { AdminGate } from "../components/layout/AdminGate";
import { PageShell } from "../components/layout/PageShell";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Toast } from "../components/ui/Toast";
import { apiClient } from "../services/apiClient";
import type { ListFilesResult, UpdateExpirePayload } from "../types/api";
import type { ExpirePreset, FileListItem } from "../types/file";
import { copyText } from "../utils/copy";
import { formatDate, formatFileSize } from "../utils/format";
import { buildDownloadPageUrl } from "../utils/url";

const expireOptions: Array<{ label: string; value: ExpirePreset }> = [
  { label: "1 天", value: "1d" },
  { label: "7 天", value: "7d" },
  { label: "30 天", value: "30d" },
  { label: "永不过期", value: "never" }
];

export function AdminPage() {
  return (
    <PageShell>
      <AdminGate>
        <AdminPanel />
      </AdminGate>
    </PageShell>
  );
}

function AdminPanel() {
  const [files, setFiles] = useState<FileListItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingExpireId, setUpdatingExpireId] = useState<string | null>(null);

  const fetchFiles = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiClient.get<ListFilesResult>("/api/files");
      setFiles(
        result.files.map((item) => ({
          ...item,
          downloadLink: buildDownloadPageUrl(item.id)
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载文件列表失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchFiles();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice("");
    }, 2200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);

  const filteredFiles = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return files;
    return files.filter((item) => item.fileName.toLowerCase().includes(keyword) || item.id.includes(keyword));
  }, [files, query]);

  const handleDelete = async (id: string) => {
    if (!window.confirm("确认删除该文件？此操作不可恢复。")) return;
    setDeletingId(id);
    setError("");
    setNotice("");
    try {
      await apiClient.delete<{ deleted: true }>(`/api/file?id=${encodeURIComponent(id)}`);
      setFiles((current) => current.filter((item) => item.id !== id));
      setNotice("文件已删除");
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateExpire = async (id: string, expiresPreset: ExpirePreset) => {
    const payload: UpdateExpirePayload = { expiresPreset };
    setUpdatingExpireId(id);
    setError("");
    setNotice("");
    try {
      await apiClient.patch<{ updated: true }>(`/api/file?id=${encodeURIComponent(id)}`, payload);
      const nextExpiresAt = calculateExpiresAtForClient(expiresPreset);
      setFiles((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                expiresAt: nextExpiresAt,
                status: nextExpiresAt && new Date(nextExpiresAt).getTime() <= Date.now() ? "expired" : "active"
              }
            : item
        )
      );
      setNotice("过期时间已更新");
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新过期时间失败");
    } finally {
      setUpdatingExpireId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Toast message={notice} visible={Boolean(notice)} />

      <Card>
        <h1 className="text-2xl font-semibold text-slate-900">文件管理</h1>
        <p className="mt-2 text-sm text-slate-600">查看已上传文件，支持复制链接、修改过期时间和删除。</p>
        <Input className="mt-4 max-w-md" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="按文件名或 ID 搜索" />
      </Card>

      <Card>
        {loading ? <p className="text-sm text-slate-600">正在加载...</p> : null}
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {!loading && filteredFiles.length === 0 ? <p className="text-sm text-slate-600">暂无文件记录</p> : null}

        <div className="space-y-4">
          {filteredFiles.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{item.fileName}</p>
                <div className="flex items-center gap-2">
                  <Badge
                    label={item.status === "active" ? "正常" : item.status === "expired" ? "已过期" : "不可用"}
                    tone={item.status === "active" ? "success" : item.status === "expired" ? "warning" : "muted"}
                  />
                  <Badge label={item.requiresExtractionCode ? "提取码已启用" : "无提取码"} />
                </div>
              </div>
              <div className="mt-2 text-sm text-slate-600">
                <p>ID：{item.id}</p>
                <p>大小：{formatFileSize(item.fileSize)}</p>
                <p>上传：{formatDate(item.uploadedAt)}</p>
                <p>过期：{formatDate(item.expiresAt)}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a href={item.downloadLink}>
                  <Button variant="secondary">下载</Button>
                </a>
                <Button variant="ghost" onClick={() => copyText(item.downloadLink)}>
                  复制下载链接
                </Button>
                <Select
                  className="w-auto"
                  defaultValue=""
                  disabled={updatingExpireId === item.id || deletingId === item.id}
                  onChange={(event) => {
                    const value = event.target.value as ExpirePreset | "";
                    if (!value) return;
                    void handleUpdateExpire(item.id, value);
                    event.currentTarget.value = "";
                  }}
                >
                  <option value="" disabled>
                    修改过期时间
                  </option>
                  {expireOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <Button variant="danger" disabled={deletingId === item.id} onClick={() => handleDelete(item.id)}>
                  {deletingId === item.id ? "删除中..." : "删除"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function calculateExpiresAtForClient(preset: ExpirePreset): string | null {
  if (preset === "never") return null;

  const next = new Date();
  if (preset === "1d") next.setDate(next.getDate() + 1);
  if (preset === "7d") next.setDate(next.getDate() + 7);
  if (preset === "30d") next.setDate(next.getDate() + 30);
  return next.toISOString();
}
