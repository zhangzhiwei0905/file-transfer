export function buildDownloadPageUrl(id: string, origin = window.location.origin): string {
  return `${origin}/download/${encodeURIComponent(id)}`;
}
