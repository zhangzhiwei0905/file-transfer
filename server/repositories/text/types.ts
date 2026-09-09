export type TextRecord = {
  id: string;
  content: string;
  charCount: number;
  uploadedAt: string;
  expiresAt: string | null;
  extractionCodeHash: string | null;
  extractionCodeSalt: string | null;
  deletedAt: string | null;
};

export type TextRepository = {
  create(record: TextRecord): Promise<void>;
  getById(id: string): Promise<TextRecord | null>;
  list(): Promise<TextRecord[]>;
  update(id: string, patch: Partial<TextRecord>): Promise<TextRecord | null>;
  markDeleted(id: string): Promise<TextRecord | null>;
};
