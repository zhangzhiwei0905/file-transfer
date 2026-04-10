import { upload } from "@vercel/blob/client";
import { useMemo, useRef, useState } from "react";
import { AdminGate } from "../components/layout/AdminGate";
import { PageShell } from "../components/layout/PageShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { ProgressBar } from "../components/ui/ProgressBar";
import { Select } from "../components/ui/Select";
import { apiClient } from "../services/apiClient";
import type { CreateFileResult, UploadMetadataPayload } from "../types/api";
import type { ExpirePreset } from "../types/file";
import { copyText } from "../utils/copy";
import { formatFileSize } from "../utils/format";
import { createFileId } from "../utils/id";
import { buildDownloadPageUrl } from "../utils/url";

type UploadResult = {
  id: string;
  downloadLink: string;
};

const expireOptions: Array<{ label: string; value: ExpirePreset }> = [
  { label: "1 天", value: "1d" },
  { label: "7 天", value: "7d" },
  { label: "30 天", value: "30d" },
  { label: "永不过期", value: "never" }
];

const maxFileSizeMb = Number(import.meta.env.VITE_MAX_FILE_SIZE_MB ?? 200);

export function UploadPage() {
  return (
    <PageShell>
      <AdminGate>
        <UploadPanel />
      </AdminGate>
    </PageShell>
  );
}

function UploadPanel() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [extractionCode, setExtractionCode] = useState("");
  const [expiresPreset, setExpiresPreset] = useState<ExpirePreset>("7d");
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<"idle" | "uploading" | "saving">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<UploadResult | null>(null);

  const fileTooLarge = useMemo(() => {
    if (!file) return false;
    return file.size > maxFileSizeMb * 1024 * 1024;
  }, [file]);

  const resetError = () => {
    setError("");
  };

  const handleUpload = async () => {
    if (!file) {
      setError("请先选择文件");
      return;
    }
    if (fileTooLarge) {
      setError(`文件超过 ${maxFileSizeMb}MB 限制`);
      return;
    }

    setIsUploading(true);
    setProgress(0);
    setUploadStage("uploading");
    setError("");
    setResult(null);

    try {
      const id = createFileId();
      const path = `${id}/${sanitizeFileName(file.name)}`;

      const blob = await upload(path, file, {
        access: "public",
        multipart: true,
        handleUploadUrl: "/api/upload/token",
        clientPayload: JSON.stringify({ id, fileName: file.name }),
        onUploadProgress: (event) => {
          setProgress(event.percentage);
        }
      });

      setProgress(100);
      setUploadStage("saving");

      const payload: UploadMetadataPayload = {
        id,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        blobUrl: blob.url,
        blobPathname: blob.pathname,
        expiresPreset,
        extractionCode: extractionCode || undefined
      };

      const createResult = await apiClient.post<CreateFileResult>("/api/files", payload);
      setResult({ id: createResult.id, downloadLink: buildDownloadPageUrl(createResult.id) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传失败，请稍后重试");
    } finally {
      setIsUploading(false);
      setUploadStage("idle");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <h1 className="text-2xl font-semibold text-slate-900">上传文件</h1>
        <p className="mt-2 text-sm text-slate-600">
          支持拖拽和点击选择。单文件上传，最大 {maxFileSizeMb}MB。上传完成后会生成可分享的下载链接。
        </p>
      </Card>

      <Card>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDrop={(event) => {
            event.preventDefault();
            resetError();
            const droppedFile = event.dataTransfer.files[0];
            if (droppedFile) setFile(droppedFile);
          }}
          onDragOver={(event) => event.preventDefault()}
          className="flex h-48 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-600 transition hover:border-brand-500 hover:bg-brand-50"
        >
          <p className="text-base font-medium">{file ? file.name : "拖拽文件到这里，或点击选择文件"}</p>
          <p className="mt-2 text-sm">{file ? formatFileSize(file.size) : "仅支持单文件上传"}</p>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          hidden
          onChange={(event) => {
            resetError();
            const selected = event.target.files?.[0] ?? null;
            setFile(selected);
          }}
        />

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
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

        {fileTooLarge ? <p className="mt-3 text-sm text-rose-600">文件大小超出限制，请更换文件。</p> : null}
        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button disabled={isUploading || !file || fileTooLarge} onClick={handleUpload}>
            {isUploading ? "上传中..." : "开始上传"}
          </Button>
        </div>

        {isUploading ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center justify-between gap-3 text-sm text-slate-600">
              <span>{uploadStage === "saving" ? "正在保存文件记录..." : "正在上传文件..."}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <ProgressBar value={progress} />
          </div>
        ) : null}
      </Card>

      {result ? (
        <Card>
          <h2 className="text-lg font-semibold text-slate-900">上传成功</h2>
          <div className="mt-4 space-y-2 text-sm text-slate-700">
            <p>文件 ID：{result.id}</p>
            <p className="break-all">下载链接：{result.downloadLink}</p>
          </div>
          <Button
            variant="ghost"
            className="mt-4"
            onClick={async () => {
              await copyText(result.downloadLink);
            }}
          >
            复制下载链接
          </Button>
        </Card>
      ) : null}
    </div>
  );
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^\w.-\u4e00-\u9fa5]/g, "_");
}
