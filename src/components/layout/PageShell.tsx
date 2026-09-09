import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../ui/cn";

type PageShellProps = {
  children: ReactNode;
};

const navItems = [
  { to: "/", label: "首页" },
  { to: "/upload", label: "上传" },
  { to: "/download", label: "下载" },
  { to: "/text", label: "文本" },
  { to: "/admin", label: "管理" }
];

export function PageShell({ children }: PageShellProps) {
  const location = useLocation();

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
      <header className="mb-8 rounded-2xl border border-slate-200 bg-white/85 px-4 py-3 shadow-soft backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="text-lg font-semibold text-slate-900">
            轻传
          </Link>
          <nav className="flex items-center gap-2 rounded-xl bg-slate-100/90 p-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm transition",
                  location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
