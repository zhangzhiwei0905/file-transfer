import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageShell } from "../components/layout/PageShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";

export function DownloadEntryPage() {
  const [fileId, setFileId] = useState("");
  const [showManualLookup, setShowManualLookup] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!fileId.trim()) return;
    navigate(`/download/${fileId.trim()}`);
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="border-brand-100 bg-brand-50/70">
          <p className="text-sm font-medium text-brand-700">推荐主路径</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">先去管理页找最近上传的文件</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            如果你是在公司电脑上取自己刚上传的文件，通常不需要记文件 ID。登录管理页后，可以直接从最近文件里快速找到并下载。
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/admin">
              <Button className="px-6">进入管理页</Button>
            </Link>
            <Button variant="ghost" onClick={() => setShowManualLookup((current) => !current)}>
              {showManualLookup ? "收起手动查找" : "我有文件 ID，手动查找"}
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-slate-900">这个页面适合什么场景</h2>
          <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-medium text-slate-900">适合</p>
              <p className="mt-2">你已经拿到了文件 ID，或者别人直接发给了你具体文件入口。</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-medium text-slate-900">不适合</p>
              <p className="mt-2">你只是想在另一台电脑上找到自己刚上传的文件。这种情况直接去管理页会更快。</p>
            </div>
          </div>
        </Card>

        {showManualLookup ? (
          <Card className="mx-auto max-w-xl">
            <h2 className="text-xl font-semibold text-slate-900">手动查找文件</h2>
            <p className="mt-2 text-sm text-slate-600">如果你已经知道文件 ID，可以在这里直接跳转到文件详情页。</p>
            <form className="mt-5 space-y-3" onSubmit={handleSubmit}>
              <Input value={fileId} onChange={(event) => setFileId(event.target.value)} placeholder="请输入文件 ID" />
              <Button type="submit" className="w-full">
                查看文件信息
              </Button>
            </form>
          </Card>
        ) : null}
      </div>
    </PageShell>
  );
}
