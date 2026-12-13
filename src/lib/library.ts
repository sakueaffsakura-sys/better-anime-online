import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export type Ref = { path: string; title: string; image: string };
export type HistoryItem = {
  ref: Ref;
  season: number;
  episode: number;
  episodeId: string | number;
  episodeTitle?: string;
  language?: string;
  position: number;
  duration: number;
  time: number;
};
export type Library = {
  favorites?: Ref[];
  history?: HistoryItem[];
  watched?: unknown[];
  completed?: unknown[];
  [k: string]: unknown;
};

export const watchedKey = (animeId: string | number, season: number, number: number) =>
  `/anime/${animeId}:${season}:${number}`;

async function readLibrary(userId: string): Promise<Library> {
  const { data, error } = await supabase()
    .from("user_library")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  const d: unknown = data?.data;
  return d && typeof d === "object" ? (d as Library) : {};
}

export function useLibrary() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["library", userId],
    queryFn: () => readLibrary(userId ?? ""),
    enabled: !!userId,
  });
  const mutation = useMutation({
    // Always re-read the stored row and merge, so fields the Android app writes survive.
    mutationFn: async (update: (lib: Library) => Library) => {
      if (!userId) throw new Error("Faça login para salvar");
      const current = await readLibrary(userId);
      const next = { ...current, ...update(current) };
      const { error } = await supabase()
        .from("user_library")
        .upsert({ user_id: userId, data: next, updated_at: new Date().toISOString() });
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => qc.setQueryData(["library", userId], next),
  });
  return { lib: query.data ?? {}, loggedIn: !!userId, update: mutation.mutate, saving: mutation.isPending };
}
