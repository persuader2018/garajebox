import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { GarageState } from "@/types/garage";

export async function pullGarageFromCloud(
  userId: string
): Promise<{ data: GarageState | null; updatedAt?: string; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { data: null, error: "Supabase no está configurado en el entorno." };
  }

  const { data, error } = await supabase
    .from("garaje_user_data")
    .select("data, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }
  if (!data?.data) {
    return { data: null };
  }
  return {
    data: data.data as GarageState,
    updatedAt: data.updated_at as string | undefined,
  };
}

export async function pushGarageToCloud(
  userId: string,
  state: GarageState
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado en el entorno." };
  }

  const now = new Date().toISOString();
  const payload: GarageState = {
    ...state,
    isDemoMode: false,
    lastCloudSyncAt: now,
    lastModifiedAt: state.lastModifiedAt || now,
  };

  const { error } = await supabase.from("garaje_user_data").upsert(
    {
      user_id: userId,
      data: payload,
      updated_at: payload.lastModifiedAt,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, updatedAt: payload.lastModifiedAt };
}
