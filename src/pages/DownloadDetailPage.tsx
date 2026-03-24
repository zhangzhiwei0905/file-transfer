import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { PageShell } from "../components/layout/PageShell";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { apiClient } from "../services/apiClient";
import type { FileDetailResult, VerifyCodeResult } from "../types/api";
import type { FileRecordView } from "../types/file";
import { formatDate, formatFileSize } from "../utils/format";

export function DownloadDetailPage() {
  const { id = "" } = useParams();
  const [file, setFile] = useState<FileRecordView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [extractionCode, setExtractionCode] = useState("");
  const [downloadToken, setDownloadToken] = useState("");
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError("");
      try {
        const result = await apiClient.get<FileDetailResult>(`/api/file?id=${encodeURIComponent(id)}`);
        setFile(result.file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "文件查询失败");
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      void fetchDetail();
    }
  }, [id]);

  const statusLabel = useMemo(() => {
    if (!file) return null;
    if (file.status === "active") return <Badge label="可下载" tone="success" />;
    if (file.status === "expired") return <Badge label="已过期" tone="warning" />;
    return <Badge label="不可用" tone="muted" />;
  }, [file]);

  const handleVerify = async () => {
    if (!id || !extractionCode.trim()) return;
    setVerifying(true);
    setError("");
    try {
      const result = await apiClient.post<VerifyCodeResult>(`/api/file-verify?id=${encodeURIComponent(id)}`, {
        extractionCode: extractionCode.trim()
      });
      setDownloadToken(result.downloadToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提取码验证失败");
    } finally {
      setVerifying(false);
    }
  };

  const downloadHref = `/api/file-download?id=${encodeURIComponent(id)}${downloadToken ? `&token=${encodeURIComponent(downloadToken)}` : ""}`;

  return (
    <PageShell>
      <Card className="mx-auto max-w-xl">
        <h1 className="text-2xl font-semibold text-slate-900">文件详情</h1>
        <p className="mt-2 text-sm text-slate-600">文件 ID：{id}</p>

        {loading ? <p className="mt-4 text-sm text-slate-600">正在加载文件信息...</p> : null}
        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

        {file ? (
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <div className="flex items-center justify-between">
              <span>{file.fileName}</span>
              {statusLabel}
            </div>
            <p>文件大小：{formatFileSize(file.fileSize)}</p>
            <p>上传时间：{formatDate(file.uploadedAt)}</p>
            <p>过期时间：{formatDate(file.expiresAt)}</p>
            {file.status === "active" && !file.requiresExtractionCode ? (
              <p className="text-sm text-slate-500">文件已就绪，请点击下方按钮开始下载。</p>
            ) : null}

            {file.status === "active" && file.requiresExtractionCode && !downloadToken ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-sm text-slate-700">该文件需要提取码</p>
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

            {file.status === "active" && (!file.requiresExtractionCode || downloadToken) ? (
              <a href={downloadHref}>
                <Button className="mt-2 w-full">下载文件</Button>
              </a>
            ) : null}
          </div>
        ) : null}
      </Card>
    </PageShell>
  );
}
