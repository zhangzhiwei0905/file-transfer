import { env } from "../../config/env.js";
import { dbMetadataRepository } from "./db.repository.js";
import { mockMetadataRepository } from "./mock.repository.js";
import type { MetadataRepository } from "./types.js";

let repository: MetadataRepository | null = null;

export function getMetadataRepository(): MetadataRepository {
  if (repository) return repository;
  repository = env.metadataMode === "db" ? dbMetadataRepository : mockMetadataRepository;
  return repository;
}
