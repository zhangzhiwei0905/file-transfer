import type { ExpirePreset, FileListItem, FileRecordView } from "./file";
import type { TextListItem, TextRecordView } from "./text";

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

export type CreateTextPayload = {
  content: string;
  expiresPreset: ExpirePreset;
  extractionCode?: string;
};

export type CreateTextResult = {
  id: string;
  shareLink: string;
};

export type TextDetailResult = {
  text: TextRecordView;
};

export type TextContentResult = {
  content: string;
};

export type ListTextsResult = {
  texts: TextListItem[];
};
