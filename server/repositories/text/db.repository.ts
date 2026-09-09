import { getSupabaseClient } from "../../supabase/client.js";
import type { TextRecord, TextRepository } from "./types.js";

const TABLE_NAME = "text_records";

type TextRecordRow = {
  id: string;
  content: string;
  char_count: number;
  uploaded_at: string;
  expires_at: string | null;
  extraction_code_hash: string | null;
  extraction_code_salt: string | null;
  deleted_at: string | null;
};

function toRow(record: TextRecord): TextRecordRow {
  return {
    id: record.id,
    content: record.content,
    char_count: record.charCount,
    uploaded_at: record.uploadedAt,
    expires_at: record.expiresAt,
    extraction_code_hash: record.extractionCodeHash,
    extraction_code_salt: record.extractionCodeSalt,
    deleted_at: record.deletedAt
  };
}

function fromRow(row: TextRecordRow): TextRecord {
  return {
    id: row.id,
    content: row.content,
    charCount: row.char_count,
    uploadedAt: row.uploaded_at,
    expiresAt: row.expires_at,
    extractionCodeHash: row.extraction_code_hash,
    extractionCodeSalt: row.extraction_code_salt,
    deletedAt: row.deleted_at
  };
}

function patchToRow(patch: Partial<TextRecord>): Partial<TextRecordRow> {
  const rowPatch: Partial<TextRecordRow> = {};

  if (patch.content !== undefined) rowPatch.content = patch.content;
  if (patch.charCount !== undefined) rowPatch.char_count = patch.charCount;
  if (patch.uploadedAt !== undefined) rowPatch.uploaded_at = patch.uploadedAt;
  if (patch.expiresAt !== undefined) rowPatch.expires_at = patch.expiresAt;
  if (patch.extractionCodeHash !== undefined) rowPatch.extraction_code_hash = patch.extractionCodeHash;
  if (patch.extractionCodeSalt !== undefined) rowPatch.extraction_code_salt = patch.extractionCodeSalt;
  if (patch.deletedAt !== undefined) rowPatch.deleted_at = patch.deletedAt;

  return rowPatch;
}

async function getOneById(id: string): Promise<TextRecord | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLE_NAME).select("*").eq("id", id).limit(1);

  if (error) {
    throw new Error(`Supabase 查询失败: ${error.message}`);
  }

  const row = (data as TextRecordRow[] | null)?.[0] ?? null;
  return row ? fromRow(row) : null;
}

export const dbTextRepository: TextRepository = {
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

    return ((data as TextRecordRow[] | null) ?? []).map(fromRow);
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
