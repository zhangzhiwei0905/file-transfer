import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { PageShell } from "../components/layout/PageShell";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { apiClient } from "../services/apiClient";
import type { TextContentResult, TextDetailResult, VerifyCodeResult } from "../types/api";
import type { TextRecordView } from "../types/text";
import { copyText } from "../utils/copy";
import { formatDate } from "../utils/format";

export function TextViewPage() {
  const { id = "" } = useParams();
  const [text, setText] = useState<TextRecordView | null>(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [error, setError] = useState("");
  const [extractionCode, setExtractionCode] = useState("");
  const [downloadToken, setDownloadToken] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError("");
      setText(null);
      setContent("");
      setDownloadToken("");
      try {
        const result = await apiClient.get<TextDetailResult>(`/api/text?id=${encodeURIComponent(id)}`);
        setText(result.text);
      } catch (err) {
        setError(err instanceof Error ? err.message : "文本查询失败");
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      void fetchDetail();
    }
  }, [id]);

  const needVerify = Boolean(text?.requiresExtractionCode) && !downloadToken;

  useEffect(() => {
    const fetchContent = async () => {
      if (!id || !text || text.status !== "active" || needVerify) return;
      setLoadingContent(true);
      setError("");
      try {
        const tokenSuffix = downloadToken ? `&token=${encodeURIComponent(downloadToken)}` : "";
        const result = await apiClient.get<TextContentResult>(`/api/text-content?id=${encodeURIComponent(id)}${tokenSuffix}`);
        setContent(result.content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "文本内容加载失败");
      } finally {
        setLoadingContent(false);
      }
    };
    void fetchContent();
  }, [id, text, needVerify, downloadToken]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => {
      setCopied(false);
    }, 2200);
    return () => {
      window.clearTimeout(timer);
    };
  }, [copied]);

  const statusLabel = useMemo(() => {
    if (!text) return null;
    if (text.status === "active") return <Badge label="可查看" tone="success" />;
    if (text.status === "expired") return <Badge label="已过期" tone="warning" />;
    return <Badge label="不可用" tone="muted" />;
  }, [text]);

  const handleVerify = async () => {
    if (!id || !extractionCode.trim()) return;
    setVerifying(true);
    setError("");
    try {
      const result = await apiClient.post<VerifyCodeResult>(`/api/text-verify?id=${encodeURIComponent(id)}`, {
        extractionCode: extractionCode.trim()
      });
      setDownloadToken(result.downloadToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提取码验证失败");
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyContent = async () => {
    if (!content) return;
    await copyText(content);
    setCopied(true);
  };

  return (
    <PageShell>
      <Card className="mx-auto max-w-xl">
        <h1 className="text-2xl font-semibold text-slate-900">文本内容</h1>
        <p className="mt-2 text-sm text-slate-600">文本 ID：{id}</p>

        {loading ? <p className="mt-4 text-sm text-slate-600">正在加载文本信息...</p> : null}
        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

        {text ? (
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <div className="flex items-center justify-between">
              <span>共 {text.charCount.toLocaleString()} 字符</span>
              {statusLabel}
            </div>
            <p>上传时间：{formatDate(text.uploadedAt)}</p>
            <p>过期时间：{formatDate(text.expiresAt)}</p>

            {text.status === "active" && needVerify ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-sm text-slate-700">该文本需要提取码</p>
                <Input
                  value={extractionCode}
                  onChange={(event) => setExtractionCode(event.target.value)}
                  placeholder="输入提取码"
                />
                <Button className="mt-3" onClick={handleVerify} disabled={verifying || !extractionCode.trim()}>
                  {verifying ? "验证中..." : "验证提取码"}
                </Button>
              </div>
            ) : null}

            {text.status === "active" && !needVerify ? (
              <div className="space-y-3">
                {loadingContent ? <p className="text-sm text-slate-600">正在加载文本内容...</p> : null}
                {content ? (
                  <>
                    <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm text-slate-800">
                      {content}
                    </pre>
                    <Button className="w-full" onClick={handleCopyContent}>
                      {copied ? "已复制到剪贴板" : "复制全部文本"}
                    </Button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>
    </PageShell>
  );
}
