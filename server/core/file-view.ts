import type { FileRecord } from "../repositories/metadata/types.js";
import { calcFileStatus } from "./validators.js";

export function toFileView(record: FileRecord) {
  return {
    id: record.id,
    fileName: record.fileName,
    fileSize: record.fileSize,
    mimeType: record.mimeType,
    uploadedAt: record.uploadedAt,
    expiresAt: record.expiresAt,
    requiresExtractionCode: Boolean(record.extractionCodeHash),
    status: calcFileStatus(record.expiresAt, record.deletedAt)
  };
}
