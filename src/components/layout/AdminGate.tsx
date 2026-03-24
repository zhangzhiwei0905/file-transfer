import { useEffect, useState, type ReactNode } from "react";
import { apiClient } from "../../services/apiClient";
import type { LoginPayload } from "../../types/api";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";

type AdminGateProps = {
  children: ReactNode;
};

export function AdminGate({ children }: AdminGateProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await apiClient.get<{ isAuthed: boolean }>("/api/auth/me");
        setIsAuthed(true);
      } catch {
        setIsAuthed(false);
      } finally {
        setIsLoading(false);
      }
    };
    void checkAuth();
  }, []);

  if (isLoading) {
    return <Card className="text-sm text-slate-600">正在检查管理员权限...</Card>;
  }

  if (isAuthed) {
    return <>{children}</>;
  }

  const handleLogin = async () => {
    setSubmitting(true);
    setError("");
    try {
      const payload: LoginPayload = { password };
      await apiClient.post<{ isAuthed: boolean }>("/api/auth/login", payload);
      setIsAuthed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto max-w-lg">
      <h2 className="text-xl font-semibold text-slate-900">管理员验证</h2>
      <p className="mt-2 text-sm text-slate-600">上传和管理功能受保护，请先输入上传口令。</p>
      <div className="mt-4 space-y-3">
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="请输入上传口令"
          autoComplete="current-password"
        />
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <Button disabled={!password || submitting} onClick={handleLogin}>
          {submitting ? "验证中..." : "进入管理模式"}
        </Button>
      </div>
    </Card>
  );
}
