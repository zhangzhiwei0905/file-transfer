import type { ExpirePreset } from "../repositories/metadata/types.js";

const expireSet = new Set<ExpirePreset>(["1d", "7d", "30d", "never"]);

export const MAX_TEXT_LENGTH = 100_000;

export function isExpirePreset(value: string): value is ExpirePreset {
  return expireSet.has(value as ExpirePreset);
}

export function calcExpiresAt(preset: ExpirePreset): string | null {
  if (preset === "never") return null;

  const now = new Date();
  if (preset === "1d") now.setDate(now.getDate() + 1);
  if (preset === "7d") now.setDate(now.getDate() + 7);
  if (preset === "30d") now.setDate(now.getDate() + 30);
  return now.toISOString();
}

export function calcFileStatus(expiresAt: string | null, deletedAt: string | null): "active" | "expired" | "deleted" {
  if (deletedAt) return "deleted";
  if (!expiresAt) return "active";
  return new Date(expiresAt).getTime() <= Date.now() ? "expired" : "active";
}

// 返回错误信息；合法时返回 null。空内容按“空白也算空”判断，但长度按原文计算。
export function validateTextContent(content: string): string | null {
  if (!content.trim()) return "文本内容不能为空";
  if (content.length > MAX_TEXT_LENGTH) return `文本长度超出限制（最多 ${MAX_TEXT_LENGTH} 字符）`;
  return null;
}
