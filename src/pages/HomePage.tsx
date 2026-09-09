import { Link } from "react-router-dom";
import { PageShell } from "../components/layout/PageShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export function HomePage() {
  return (
    <PageShell>
      <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-8">
          <p className="text-sm font-medium text-brand-700">跨设备临时传文件</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">轻传 · 个人文件传输工具</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
            在个人电脑上传文件，在另一台设备快速下载。支持提取码、过期时间、管理删除，适合轻量级内部传输场景。
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/upload">
              <Button className="px-6">上传文件</Button>
            </Link>
            <Link to="/text">
              <Button className="px-6">分享文本</Button>
            </Link>
            <Link to="/download">
              <Button variant="ghost" className="px-6">
                下载文件
              </Button>
            </Link>
          </div>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold text-slate-900">核心能力</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>管理员口令保护上传与管理入口</li>
            <li>上传后自动生成文件 ID 与下载链接</li>
            <li>文本可直接粘贴分享，跨设备一键复制</li>
            <li>可选提取码，服务端哈希保存</li>
            <li>支持设置 1/7/30 天或永不过期</li>
            <li>管理页可删除文件并同步清理 Blob 对象</li>
          </ul>
        </Card>
      </section>
    </PageShell>
  );
}
