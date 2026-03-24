import type { MetadataRepository } from "./types.js";

export const dbMetadataRepository: MetadataRepository = {
  async create() {
    throw new Error("db 仓储未实现：请接入 Supabase/Postgres");
  },
  async getById() {
    throw new Error("db 仓储未实现：请接入 Supabase/Postgres");
  },
  async list() {
    throw new Error("db 仓储未实现：请接入 Supabase/Postgres");
  },
  async update() {
    throw new Error("db 仓储未实现：请接入 Supabase/Postgres");
  },
  async markDeleted() {
    throw new Error("db 仓储未实现：请接入 Supabase/Postgres");
  }
};
