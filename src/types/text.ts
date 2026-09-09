export type TextStatus = "active" | "expired" | "deleted";

export type TextRecordView = {
  id: string;
  charCount: number;
  uploadedAt: string;
  expiresAt: string | null;
  requiresExtractionCode: boolean;
  status: TextStatus;
};

export type TextListItem = TextRecordView & {
  shareLink: string;
};
