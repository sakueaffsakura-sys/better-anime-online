import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import { useProfiles } from "./profiles";

// Mesmo formato que o app Android grava em user_library.data:
// favorites/completed: [{path,title,image}], history: [{ref,season,episode,...}] (mais recente primeiro),
// watched: { "/anime/ID": [1,2], "/anime/ID:season:2": [1] }.
const RefSchema = z.looseObject({ path: z.string(), title: z.string().catch(""), image: z.string().catch("") });
const HistorySchema = z.looseObject({
  ref: RefSchema,
  season: z.number().catch(1),
  episode: z.number(),
  episodeId: z.union([z.string(), z.number()]).transform(String).catch(""),
  episodeTitle: z.string().catch(""),
  language: z.string().catch(""),
  position: z.number().catch(0),
  duration: z.number().catch(0),
  time: z.number().catch(0),
  hidden: z.boolean().catch(false),
});
const list = <T extends z.ZodType>(item: T) =>
  z.array(z.unknown()).catch([]).transform((a) => a.flatMap((x) => {
    const r = item.safeParse(x);
    return r.success ? [r.data] : [];
  }));
const LibrarySchema = z.looseObject({
  favorites: list(RefSchema),
  completed: list(RefSchema),
  history: list(HistorySchema),
  watched: z.record(z.string(), z.array(z.number()).catch([])).catch({}),
});

export type Ref = z.infer<typeof RefSchema>;
export type HistoryItem = z.infer<typeof HistorySchema>;
export type Library = z.infer<typeof LibrarySchema>;

const EMPTY: Library = { favorites: [], completed: [], history: [], watched: {} };

export const animePath = (animeId: string) => `/anime/${animeId}`;
const watchedKey = (path: string, season: number) => (season <= 1 ? path : `${path}:season:${season}`);

// Perfil principal (id = conta): user_library, como o app sempre gravou. Outros perfis: profile_library.
async function readLibrary(userId: string, profileId: string): Promise<Library> {
  const main = profileId === userId;
  const { data, error } = main
    ? await supabase().from("user_library").select("data").eq("user_id", userId).maybeSingle()
    : await supabase().from("profile_library").select("data").eq("profile_id", profileId).maybeSingle();
  if (error) throw error;
  const parsed = LibrarySchema.safeParse(data?.data ?? {});
  return parsed.success ? parsed.data : EMPTY;
}

export function isFavorite(lib: Library, path: string) {
  return lib.favorites.some((f) => f.path === path);
}

export function toggleFavorite(lib: Library, ref: Ref): Partial<Library> {
  return isFavorite(lib, ref.path)
    ? { favorites: lib.favorites.filter((f) => f.path !== ref.path) }
    : { favorites: [ref, ...lib.favorites] };
}

export function isWatched(lib: Library, path: string, season: number, episode: number) {
  return lib.watched[watchedKey(path, season)]?.includes(episode) ?? false;
}

export function setWatched(lib: Library, path: string, season: number, episodes: number[], on: boolean): Partial<Library> {
  const key = watchedKey(path, season);
  const current = new Set(lib.watched[key] ?? []);
  for (const e of episodes) {
    if (on) current.add(e);
    else current.delete(e);
  }
  const { [key]: _old, ...others } = lib.watched;
  const sorted = Array.from(current).toSorted((a, b) => a - b);
  return { watched: sorted.length > 0 ? { ...others, [key]: sorted } : others };
}

export function isCompleted(lib: Library, path: string) {
  return lib.completed.some((f) => f.path === path);
}

export function toggleCompleted(lib: Library, ref: Ref): Partial<Library> {
  return isCompleted(lib, ref.path)
    ? { completed: lib.completed.filter((f) => f.path !== ref.path) }
    : { completed: [ref, ...lib.completed] };
}

export function recordHistory(lib: Library, item: HistoryItem): Partial<Library> {
  const rest = lib.history.filter((h) => h.ref.path !== item.ref.path);
  return { history: [item, ...rest].slice(0, 100) };
}

export function useLibrary() {
  const { session } = useAuth();
  const { libraryId } = useProfiles();
  const userId = session?.user.id;
  const profileId = libraryId ?? userId ?? "";
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["library", userId, profileId],
    queryFn: () => readLibrary(userId ?? "", profileId),
    enabled: !!userId && !!profileId,
  });
  const mutation = useMutation({
    // Sempre relê a linha gravada e mescla, para não apagar o que o app Android salvou.
    mutationFn: async (update: (lib: Library) => Partial<Library>) => {
      if (!userId) throw new Error("Faça login para salvar");
      const current = await readLibrary(userId, profileId);
      const next: Library = { ...current, ...update(current) };
      const updated_at = new Date().toISOString();
      const { error } =
        profileId === userId
          ? await supabase().from("user_library").upsert({ user_id: userId, data: next, updated_at })
          : await supabase()
              .from("profile_library")
              .upsert({ profile_id: profileId, user_id: userId, data: next, updated_at }, { onConflict: "profile_id" });
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => qc.setQueryData(["library", userId, profileId], next),
  });
  return {
    lib: query.data ?? EMPTY,
    loggedIn: !!userId,
    update: mutation.mutate,
    updateAsync: mutation.mutateAsync,
    saving: mutation.isPending,
  };
}
