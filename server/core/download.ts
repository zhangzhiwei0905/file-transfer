function toAsciiFilename(input: string): string {
  // 先去掉会破坏 header 的字符（引号、反斜杠、CR/LF），再把非 ASCII 压成下划线
  const normalized = input.replace(/[\r\n"\\]/g, "_");
  const ascii = normalized.replace(/[^\x20-\x7E]/g, "_");
  return ascii || "download";
}

function encodeRFC5987(input: string): string {
  // encodeURIComponent 不会转义 ! ' ( ) * ~ ；RFC 5987 的 attr-char 里
  // ! # $ & + - . ^ _ ` | ~ 是允许的，需要额外补转义的只有 ' ( ) *
  return encodeURIComponent(input).replace(
    /['()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()
  );
}

export function buildAttachmentDisposition(fileName: string): string {
  const fallback = toAsciiFilename(fileName);
  const encoded = encodeRFC5987(fileName) || "download";
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
