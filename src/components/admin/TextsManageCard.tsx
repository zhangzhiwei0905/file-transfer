import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { apiClient } from "../../services/apiClient";
import type { ListTextsResult, UpdateExpirePayload } from "../../types/api";
import type { ExpirePreset } from "../../types/file";
import type { TextListItem } from "../../types/text";
import { copyText } from "../../utils/copy";
import { formatDate } from "../../utils/format";
import { buildTextPageUrl } from "../../utils/url";

const expireOptions: Array<{ label: string; value: ExpirePreset }> = [
  { label: "1 天", value: "1d" },
  { label: "7 天", value: "7d" },
  { label: "30 天", value: "30d" },
  { label: "永不过期", value: "never" }
];

export function TextsManageCard() {
  const [texts, setTexts] = useState<TextListItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingExpireId, setUpdatingExpireId] = useState<string | null>(null);

  const fetchTexts = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiClient.get<ListTextsResult>("/api/texts");
      setTexts(result.texts.map((item) => ({ ...item, shareLink: buildTextPageUrl(item.id) })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载文本列表失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTexts();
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

  const filteredTexts = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return texts;
    return texts.filter((item) => item.id.includes(keyword));
  }, [texts, query]);

  const handleDelete = async (id: string) => {
    if (!window.confirm("确认删除该文本？此操作不可恢复。")) return;
    setDeletingId(id);
    setError("");
    setNotice("");
    try {
      await apiClient.delete<{ deleted: true }>(`/api/text?id=${encodeURIComponent(id)}`);
      setTexts((current) => current.filter((item) => item.id !== id));
      setNotice("文本已删除");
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
      await apiClient.patch<{ updated: true }>(`/api/text?id=${encodeURIComponent(id)}`, payload);
      await fetchTexts();
      setNotice("过期时间已更新");
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新过期时间失败");
    } finally {
      setUpdatingExpireId(null);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">文本管理</h2>
          <p className="mt-2 text-sm text-slate-600">
            管理通过「分享文本」创建的文本片段，支持复制分享链接、修改过期时间和删除。
          </p>
        </div>
        <Input
          className="max-w-md"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="按文本 ID 搜索"
        />
      </div>

      {loading ? <p className="mt-5 text-sm text-slate-600">正在加载...</p> : null}
      {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
      {notice ? <p className="mt-3 text-sm text-emerald-600">{notice}</p> : null}
      {!loading && filteredTexts.length === 0 ? <p className="mt-5 text-sm text-slate-600">暂无文本记录</p> : null}

      <div className="mt-5 space-y-4">
        {filteredTexts.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-slate-900">{item.id}</p>
              <div className="flex items-center gap-2">
                <Badge
                  label={item.status === "active" ? "正常" : item.status === "expired" ? "已过期" : "不可用"}
                  tone={item.status === "active" ? "success" : item.status === "expired" ? "warning" : "muted"}
                />
                <Badge label={item.requiresExtractionCode ? "提取码已启用" : "无提取码"} />
              </div>
            </div>
            <div className="mt-2 text-sm text-slate-600">
              <p>字符数：{item.charCount.toLocaleString()}</p>
              <p>上传：{formatDate(item.uploadedAt)}</p>
              <p>过期：{formatDate(item.expiresAt)}</p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link to={`/text/${item.id}`}>
                <Button variant="secondary">查看</Button>
              </Link>
              <Button variant="ghost" onClick={() => copyText(item.shareLink)}>
                复制分享链接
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
  );
}
