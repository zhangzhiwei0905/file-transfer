function toAsciiFilename(input: string): string {
  const normalized = input.replace(/[\r\n"]/g, "_");
  const ascii = normalized.replace(/[^\x20-\x7E]/g, "_");
  return ascii || "download";
}

function encodeRFC5987(input: string): string {
  return encodeURIComponent(input)
    .replace(/['()]/g, escape)
    .replace(/\*/g, "%2A");
}

export function buildAttachmentDisposition(fileName: string): string {
  const fallback = toAsciiFilename(fileName);
  const encoded = encodeRFC5987(fileName);
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
