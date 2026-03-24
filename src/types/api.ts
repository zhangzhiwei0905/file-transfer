import type { ExpirePreset, FileListItem, FileRecordView } from "./file";

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

export type LoginPayload = {
  password: string;
};

export type UploadMetadataPayload = {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  blobUrl: string;
  blobPathname: string;
  expiresPreset: ExpirePreset;
  extractionCode?: string;
};

export type CreateFileResult = {
  id: string;
  downloadLink: string;
};

export type VerifyCodePayload = {
  extractionCode: string;
};

export type VerifyCodeResult = {
  downloadToken: string;
};

export type ListFilesResult = {
  files: FileListItem[];
};

export type UpdateExpirePayload = {
  expiresPreset: ExpirePreset;
};

export type FileDetailResult = {
  file: FileRecordView;
};
