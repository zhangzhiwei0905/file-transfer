import fs from "node:fs/promises";
import path from "node:path";
import type { FileRecord, MetadataRepository } from "./types.js";

const DATA_FILE = path.join("/tmp", "file-transfer-metadata.json");

let memoryCache = new Map<string, FileRecord>();
let isLoaded = false;

async function loadFromFileIfNeeded(): Promise<void> {
  if (isLoaded) return;
  isLoaded = true;
  try {
    const content = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(content) as FileRecord[];
    memoryCache = new Map(parsed.map((item) => [item.id, item]));
  } catch {
    memoryCache = new Map();
  }
}

async function persist(): Promise<void> {
  const all = Array.from(memoryCache.values());
  await fs.writeFile(DATA_FILE, JSON.stringify(all, null, 2), "utf-8");
}

export const mockMetadataRepository: MetadataRepository = {
  async create(record) {
    await loadFromFileIfNeeded();
    memoryCache.set(record.id, record);
    await persist();
  },
  async getById(id) {
    await loadFromFileIfNeeded();
    return memoryCache.get(id) ?? null;
  },
  async list() {
    await loadFromFileIfNeeded();
    return Array.from(memoryCache.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  },
  async update(id, patch) {
    await loadFromFileIfNeeded();
    const existing = memoryCache.get(id);
    if (!existing) return null;
    const merged = { ...existing, ...patch };
    memoryCache.set(id, merged);
    await persist();
    return merged;
  },
  async markDeleted(id) {
    const deletedAt = new Date().toISOString();
    return this.update(id, { deletedAt });
  }
};
