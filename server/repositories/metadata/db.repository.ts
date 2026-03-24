import { getSupabaseClient } from "../../supabase/client.js";
import type { FileRecord, MetadataRepository } from "./types.js";

const TABLE_NAME = "file_records";

type FileRecordRow = {
  id: string;
  blob_url: string;
  blob_pathname: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  uploaded_at: string;
  expires_at: string | null;
  extraction_code_hash: string | null;
  extraction_code_salt: string | null;
  deleted_at: string | null;
};

function toRow(record: FileRecord): FileRecordRow {
  return {
    id: record.id,
    blob_url: record.blobUrl,
    blob_pathname: record.blobPathname,
    file_name: record.fileName,
    file_size: record.fileSize,
    mime_type: record.mimeType,
    uploaded_at: record.uploadedAt,
    expires_at: record.expiresAt,
    extraction_code_hash: record.extractionCodeHash,
    extraction_code_salt: record.extractionCodeSalt,
    deleted_at: record.deletedAt
  };
}

function fromRow(row: FileRecordRow): FileRecord {
  return {
    id: row.id,
    blobUrl: row.blob_url,
    blobPathname: row.blob_pathname,
    fileName: row.file_name,
    fileSize: row.file_size,
    mimeType: row.mime_type,
    uploadedAt: row.uploaded_at,
    expiresAt: row.expires_at,
    extractionCodeHash: row.extraction_code_hash,
    extractionCodeSalt: row.extraction_code_salt,
    deletedAt: row.deleted_at
  };
}

function patchToRow(patch: Partial<FileRecord>): Partial<FileRecordRow> {
  const rowPatch: Partial<FileRecordRow> = {};

  if (patch.blobUrl !== undefined) rowPatch.blob_url = patch.blobUrl;
  if (patch.blobPathname !== undefined) rowPatch.blob_pathname = patch.blobPathname;
  if (patch.fileName !== undefined) rowPatch.file_name = patch.fileName;
  if (patch.fileSize !== undefined) rowPatch.file_size = patch.fileSize;
  if (patch.mimeType !== undefined) rowPatch.mime_type = patch.mimeType;
  if (patch.uploadedAt !== undefined) rowPatch.uploaded_at = patch.uploadedAt;
  if (patch.expiresAt !== undefined) rowPatch.expires_at = patch.expiresAt;
  if (patch.extractionCodeHash !== undefined) rowPatch.extraction_code_hash = patch.extractionCodeHash;
  if (patch.extractionCodeSalt !== undefined) rowPatch.extraction_code_salt = patch.extractionCodeSalt;
  if (patch.deletedAt !== undefined) rowPatch.deleted_at = patch.deletedAt;

  return rowPatch;
}

async function getOneById(id: string): Promise<FileRecord | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLE_NAME).select("*").eq("id", id).limit(1);

  if (error) {
    throw new Error(`Supabase 查询失败: ${error.message}`);
  }

  const row = (data as FileRecordRow[] | null)?.[0] ?? null;
  return row ? fromRow(row) : null;
}

export const dbMetadataRepository: MetadataRepository = {
  async create(record) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(TABLE_NAME).insert(toRow(record));

    if (error) {
      throw new Error(`Supabase 写入失败: ${error.message}`);
    }
  },
  async getById(id) {
    return getOneById(id);
  },
  async list() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.from(TABLE_NAME).select("*").order("uploaded_at", { ascending: false });

    if (error) {
      throw new Error(`Supabase 列表查询失败: ${error.message}`);
    }

    return ((data as FileRecordRow[] | null) ?? []).map(fromRow);
  },
  async update(id, patch) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(TABLE_NAME).update(patchToRow(patch)).eq("id", id);

    if (error) {
      throw new Error(`Supabase 更新失败: ${error.message}`);
    }

    return getOneById(id);
  },
  async markDeleted(id) {
    const deletedAt = new Date().toISOString();
    return this.update(id, { deletedAt });
  }
};
