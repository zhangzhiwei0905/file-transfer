import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminGate } from "../components/layout/AdminGate";
import { PageShell } from "../components/layout/PageShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { apiClient } from "../services/apiClient";
import type { CreateTextPayload, CreateTextResult } from "../types/api";
import type { ExpirePreset } from "../types/file";
import { copyText } from "../utils/copy";
import { buildTextPageUrl } from "../utils/url";

const expireOptions: Array<{ label: string; value: ExpirePreset }> = [
  { label: "1 天", value: "1d" },
  { label: "7 天", value: "7d" },
  { label: "30 天", value: "30d" },
  { label: "永不过期", value: "never" }
];

const maxTextLength = 100_000;

export function TextPage() {
  return (
    <PageShell>
      <AdminGate>
        <TextPanel />
      </AdminGate>
    </PageShell>
  );
}

function TextPanel() {
  const [content, setContent] = useState("");
  const [extractionCode, setExtractionCode] = useState("");
  const [expiresPreset, setExpiresPreset] = useState<ExpirePreset>("7d");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<CreateTextResult | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice("");
    }, 2200);
    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);

  const tooLong = content.length > maxTextLength;
  const canSubmit = Boolean(content.trim()) && !tooLong && !submitting;

  const handlePasteFromClipboard = async () => {
    setError("");
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        setError("剪贴板没有文本内容");
        return;
      }
      setContent(text.slice(0, maxTextLength));
    } catch {
      setError("无法读取剪贴板，请在输入框中手动粘贴（Ctrl/⌘ + V）");
    }
  };

  const handleCreate = async () => {
    if (!canSubmit) return;

    setSubmitting(true);
    setError("");
    setResult(null);
    try {
      const payload: CreateTextPayload = {
        content,
        expiresPreset,
        extractionCode: extractionCode || undefined
      };
      const created = await apiClient.post<CreateTextResult>("/api/texts", payload);
      setResult({ id: created.id, shareLink: buildTextPageUrl(created.id) });
      setContent("");
      setExtractionCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    if (!result) return;
    await copyText(result.shareLink);
    setNotice("分享链接已复制");
  };

  return (
    <div className="space-y-6">
      <Card>
        <h1 className="text-2xl font-semibold text-slate-900">分享文本</h1>
        <p className="mt-2 text-sm text-slate-600">
          粘贴任意文本（链接、代码、口令等），生成分享链接后在另一台设备打开即可查看并复制。最多 {maxTextLength.toLocaleString()} 字符。
        </p>
      </Card>

      <Card>
        <div className="flex items-end justify-between gap-3">
          <label className="block text-sm text-slate-700">文本内容</label>
          <Button variant="ghost" className="px-3 py-1.5" onClick={handlePasteFromClipboard}>
            从剪贴板粘贴
          </Button>
        </div>
        <textarea
          className="mt-2 h-56 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          value={content}
          maxLength={maxTextLength}
          onChange={(event) => setContent(event.target.value)}
          placeholder="在这里粘贴或输入要分享的文本..."
        />
        <p className={`mt-1.5 text-right text-xs ${tooLong ? "text-rose-600" : "text-slate-500"}`}>
          {content.length.toLocaleString()} / {maxTextLength.toLocaleString()} 字符
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-slate-700">提取码（可选）</label>
            <Input
              value={extractionCode}
              onChange={(event) => setExtractionCode(event.target.value)}
              placeholder="不填则无需提取码"
              maxLength={20}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm text-slate-700">过期时间</label>
            <Select value={expiresPreset} onChange={(event) => setExpiresPreset(event.target.value as ExpirePreset)}>
              {expireOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {tooLong ? <p className="mt-3 text-sm text-rose-600">文本超出长度限制，请删减后重试。</p> : null}
        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

        <div className="mt-4">
          <Button disabled={!canSubmit} onClick={handleCreate}>
            {submitting ? "创建中..." : "生成分享链接"}
          </Button>
        </div>
      </Card>

      {result ? (
        <Card>
          <h2 className="text-lg font-semibold text-slate-900">分享链接已生成</h2>
          <div className="mt-4 space-y-2 text-sm text-slate-700">
            <p>文本 ID：{result.id}</p>
            <p className="break-all">分享链接：{result.shareLink}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={handleCopyLink}>复制分享链接</Button>
            <Link to={`/text/${result.id}`}>
              <Button variant="ghost">打开查看页</Button>
            </Link>
          </div>
          {notice ? <p className="mt-3 text-sm text-emerald-600">{notice}</p> : null}
        </Card>
      ) : null}
    </div>
  );
}
