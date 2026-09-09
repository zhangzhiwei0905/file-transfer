import type { TextRecord } from "../repositories/text/types.js";
import { calcFileStatus } from "./validators.js";

// 对外视图：只暴露元信息，绝不含 content 与提取码哈希字段。
export function toTextView(record: TextRecord) {
  return {
    id: record.id,
    charCount: record.charCount,
    uploadedAt: record.uploadedAt,
    expiresAt: record.expiresAt,
    requiresExtractionCode: Boolean(record.extractionCodeHash),
    status: calcFileStatus(record.expiresAt, record.deletedAt)
  };
}
