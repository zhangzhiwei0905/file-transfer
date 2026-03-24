import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

let supabaseClient: ReturnType<typeof createClient<any>> | null = null;

export function getSupabaseClient() {
  if (supabaseClient) {
    return supabaseClient;
  }

  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error("Supabase 环境变量未配置完整");
  }

  supabaseClient = createClient<any>(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  return supabaseClient;
}
