import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageShell } from "../components/layout/PageShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";

export function DownloadEntryPage() {
  const [fileId, setFileId] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!fileId.trim()) return;
    navigate(`/download/${fileId.trim()}`);
  };

  return (
    <PageShell>
      <Card className="mx-auto max-w-xl">
        <h1 className="text-2xl font-semibold text-slate-900">下载文件</h1>
        <p className="mt-2 text-sm text-slate-600">输入文件 ID，或直接打开分享链接。</p>
        <form className="mt-5 space-y-3" onSubmit={handleSubmit}>
          <Input value={fileId} onChange={(event) => setFileId(event.target.value)} placeholder="请输入文件 ID" />
          <Button type="submit" className="w-full">
            查看文件信息
          </Button>
        </form>
      </Card>
    </PageShell>
  );
}
