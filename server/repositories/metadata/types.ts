export type ExpirePreset = "1d" | "7d" | "30d" | "never";

export type FileRecord = {
  id: string;
  blobUrl: string;
  blobPathname: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  expiresAt: string | null;
  extractionCodeHash: string | null;
  extractionCodeSalt: string | null;
  deletedAt: string | null;
};

export type MetadataRepository = {
  create(record: FileRecord): Promise<void>;
  getById(id: string): Promise<FileRecord | null>;
  list(): Promise<FileRecord[]>;
  update(id: string, patch: Partial<FileRecord>): Promise<FileRecord | null>;
  markDeleted(id: string): Promise<FileRecord | null>;
};
