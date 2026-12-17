import type { DataRepository } from "@/lib/repositories/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SupabaseRepository } from "@/lib/repositories/supabase-repository";
import { SqliteRepository } from "@/lib/repositories/sqlite-repository";

export function getRepository(): DataRepository {
  if (isSupabaseConfigured()) {
    return new SupabaseRepository();
  }
  return new SqliteRepository();
}

export type { DataRepository, CreateOrderResult } from "@/lib/repositories/types";
