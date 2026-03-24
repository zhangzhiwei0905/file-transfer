export const env = {
  adminUploadPassword: process.env.ADMIN_UPLOAD_PASSWORD ?? "",
  adminSessionSecret: process.env.ADMIN_SESSION_SECRET ?? "dev-session-secret",
  downloadTokenSecret: process.env.DOWNLOAD_TOKEN_SECRET ?? "dev-download-secret",
  metadataMode: (process.env.METADATA_MODE ?? "mock") as "mock" | "db",
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB ?? 200),
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""
};

export function assertCriticalEnv(): void {
  if (!env.adminUploadPassword) {
    throw new Error("缺少环境变量 ADMIN_UPLOAD_PASSWORD");
  }

  if (env.metadataMode === "db") {
    if (!env.supabaseUrl) {
      throw new Error("缺少环境变量 SUPABASE_URL");
    }
    if (!env.supabaseServiceRoleKey) {
      throw new Error("缺少环境变量 SUPABASE_SERVICE_ROLE_KEY");
    }
  }
}
