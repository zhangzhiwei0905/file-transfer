import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminGate } from "../components/layout/AdminGate";
import { PageShell } from "../components/layout/PageShell";
import { TextsManageCard } from "../components/admin/TextsManageCard";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Toast } from "../components/ui/Toast";
import { apiClient } from "../services/apiClient";
import type { ListFilesResult, UpdateExpirePayload, VerifyCodeResult } from "../types/api";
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
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [extractionCodes, setExtractionCodes] = useState<Record<string, string>>({});
  const [downloadTokens, setDownloadTokens] = useState<Record<string, string>>({});
  const [verifyErrors, setVerifyErrors] = useState<Record<string, string>>({});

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

  const recentFiles = useMemo(() => files.filter((item) => item.status === "active").slice(0, 4), [files]);

  const clearRecentFileState = (id: string) => {
    setExtractionCodes((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setDownloadTokens((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setVerifyErrors((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("确认删除该文件？此操作不可恢复。")) return;
    setDeletingId(id);
    setError("");
    setNotice("");
    try {
      await apiClient.delete<{ deleted: true }>(`/api/file?id=${encodeURIComponent(id)}`);
      setFiles((current) => current.filter((item) => item.id !== id));
      clearRecentFileState(id);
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
      if (nextExpiresAt && new Date(nextExpiresAt).getTime() <= Date.now()) {
        clearRecentFileState(id);
      }
      setNotice("过期时间已更新");
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新过期时间失败");
    } finally {
      setUpdatingExpireId(null);
    }
  };

  const handleVerifyCode = async (id: string) => {
    const extractionCode = extractionCodes[id]?.trim();
    if (!extractionCode) return;

    setVerifyingId(id);
    setError("");
    setVerifyErrors((current) => ({ ...current, [id]: "" }));

    try {
      const result = await apiClient.post<VerifyCodeResult>(`/api/file-verify?id=${encodeURIComponent(id)}`, {
        extractionCode
      });
      setDownloadTokens((current) => ({ ...current, [id]: result.downloadToken }));
      setVerifyErrors((current) => ({ ...current, [id]: "" }));
      setNotice("提取码验证通过，可以直接下载");
    } catch (err) {
      setVerifyErrors((current) => ({
        ...current,
        [id]: err instanceof Error ? err.message : "提取码验证失败"
      }));
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Toast message={notice} visible={Boolean(notice)} />

      <Card>
        <h1 className="text-2xl font-semibold text-slate-900">文件管理</h1>
        <p className="mt-2 text-sm text-slate-600">
          在另一台电脑取文件时，先看下方最近上传的文件。管理列表保留搜索、复制链接、改过期时间和删除等操作。
        </p>
      </Card>

      <Card className="border-brand-100 bg-brand-50/60">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-brand-700">主取文件路径</p>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">最近上传的文件</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              这里优先展示最新且仍可下载的文件。普通文件可直接下载，需要提取码的文件也可以先完成验证再下载。
            </p>
          </div>
          <Badge label={`${recentFiles.length} 个可快速取用`} tone="success" />
        </div>

        {loading ? <p className="mt-5 text-sm text-slate-600">正在整理最近文件...</p> : null}
        {!loading && recentFiles.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white/80 p-5 text-sm text-slate-600">
            当前没有可直接下载的活跃文件。你仍然可以在下方管理列表中查看历史记录。
          </div>
        ) : null}

        {!loading ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {recentFiles.map((item) => {
              const directDownloadHref = `/api/file-download?id=${encodeURIComponent(item.id)}${
                item.requiresExtractionCode && downloadTokens[item.id]
                  ? `&token=${encodeURIComponent(downloadTokens[item.id])}`
                  : ""
              }`;

              return (
                <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-slate-900">{item.fileName}</p>
                    <div className="flex items-center gap-2">
                      <Badge label="最近上传" tone="success" />
                      <Badge label={item.requiresExtractionCode ? "需要提取码" : "可直接下载"} />
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-sm text-slate-600">
                    <p>大小：{formatFileSize(item.fileSize)}</p>
                    <p>上传：{formatDate(item.uploadedAt)}</p>
                    <p>过期：{formatDate(item.expiresAt)}</p>
                  </div>

                  {item.requiresExtractionCode ? (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-sm font-medium text-slate-900">先验证提取码再下载</p>
                      <Input
                        className="mt-3"
                        value={extractionCodes[item.id] ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          setExtractionCodes((current) => ({ ...current, [item.id]: value }));
                          setDownloadTokens((current) => {
                            if (!(item.id in current)) return current;
                            const next = { ...current };
                            delete next[item.id];
                            return next;
                          });
                          setVerifyErrors((current) => ({ ...current, [item.id]: "" }));
                        }}
                        placeholder="输入提取码"
                      />
                      {verifyErrors[item.id] ? <p className="mt-2 text-sm text-rose-600">{verifyErrors[item.id]}</p> : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          onClick={() => handleVerifyCode(item.id)}
                          disabled={verifyingId === item.id || !extractionCodes[item.id]?.trim()}
                        >
                          {verifyingId === item.id ? "验证中..." : downloadTokens[item.id] ? "重新验证提取码" : "验证提取码"}
                        </Button>
                        {downloadTokens[item.id] ? (
                          <a href={directDownloadHref}>
                            <Button variant="secondary">下载文件</Button>
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a href={directDownloadHref}>
                        <Button variant="secondary">直接下载</Button>
                      </a>
                      <Link to={`/download/${item.id}`}>
                        <Button variant="ghost">查看详情</Button>
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </Card>

      <TextsManageCard />

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">管理列表</h2>
            <p className="mt-2 text-sm text-slate-600">这里保留完整文件记录和管理动作，适合搜索、复制链接、修改过期时间和删除。</p>
          </div>
          <Input
            className="max-w-md"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="按文件名或 ID 搜索管理记录"
          />
        </div>

        {loading ? <p className="mt-5 text-sm text-slate-600">正在加载...</p> : null}
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {!loading && filteredFiles.length === 0 ? <p className="mt-5 text-sm text-slate-600">暂无文件记录</p> : null}

        <div className="mt-5 space-y-4">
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
