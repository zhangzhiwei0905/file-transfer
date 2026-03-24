export type ExpirePreset = "1d" | "7d" | "30d" | "never";

export type FileStatus = "active" | "expired" | "deleted" | "missing";

export type FileRecordView = {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  expiresAt: string | null;
  requiresExtractionCode: boolean;
  status: FileStatus;
};

export type FileListItem = FileRecordView & {
  downloadLink: string;
};
