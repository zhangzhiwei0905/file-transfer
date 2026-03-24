import type { ExpirePreset } from "../repositories/metadata/types.js";

const expireSet = new Set<ExpirePreset>(["1d", "7d", "30d", "never"]);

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
