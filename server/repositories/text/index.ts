import { env } from "../../config/env.js";
import { dbTextRepository } from "./db.repository.js";
import { mockTextRepository } from "./mock.repository.js";
import type { TextRepository } from "./types.js";

let repository: TextRepository | null = null;

export function getTextRepository(): TextRepository {
  if (repository) return repository;
  repository = env.metadataMode === "db" ? dbTextRepository : mockTextRepository;
  return repository;
}
