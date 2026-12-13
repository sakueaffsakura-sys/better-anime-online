import { queryOptions } from "@tanstack/react-query";

const BASE = "https://rexhwwqjmblsmwfyfnwo.supabase.co/functions/v1/anime-api";

export type Titles = { BR?: string | null; JP?: string | null; US?: string | null };

export type AnimeItem = {
  id: number | string;
  titles: Titles;
  audio?: string | null;
  poster_src?: string | null;
  poster_srcset?: string | null;
  status?: string | null;
  published_at?: string | null;
  last_episode_at?: string | null;
  most_liked?: boolean;
  season?: number;
  number?: number;
  created_at?: string;
  synopsis?: string | null;
  genres?: string[];
  episodes_count?: number;
  next_air?: { date?: string; time?: string; is_new_season?: boolean };
};

export type Carousel = { key: string; title: string; sub?: string; items: AnimeItem[] };
export type HomeData = { hero: AnimeItem[]; carousels: Carousel[] };
export type ListMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  genres?: string[];
};
export type ListData = { data: AnimeItem[]; meta: ListMeta };

export type Episode = {
  id: number | string;
  title?: string | null;
  audio?: string | null;
  season: number;
  number: number;
  still_src?: string | null;
  synopsis?: string | null;
  created_at?: string;
};

export type AnimeDetail = {
  hero: {
    id: number | string;
    titles: Titles;
    synopsis?: string | null;
    trailer?: string | null;
    poster_src?: string | null;
    backdrop_src?: string | null;
    status?: string | null;
    published_at?: string | null;
    first_episode?: { id: number | string; season: number; number: number } | null;
    age_rating?: string | null;
    audio?: string | null;
    genres?: string[];
    score?: number | null;
  };
  seasons: { number: number; title?: string }[];
  episodes: Episode[];
  recommendations?: { items: AnimeItem[] };
  relations?: { items: AnimeItem[] };
  format?: string;
};

export type Stream = {
  audio: string;
  url: string;
  qualities?: string[];
  is_offline?: boolean;
};

export type EpisodeData = {
  id: number | string;
  title?: string | null;
  season: number;
  number: number;
  anime: { id: number | string; titles: Titles; poster_src?: string | null };
  streams: Stream[];
  nextEpisode?: { id: number | string; season: number; number: number; title?: string } | null;
};

export const titleOf = (t?: Titles | null) => t?.BR ?? t?.US ?? t?.JP ?? "Sem título";

export async function api<T>(path: string, params: Record<string, string | number | undefined> = {}) {
  const url = new URL(BASE);
  url.searchParams.set("path", path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`O catálogo Better Anime não respondeu (${res.status})`);
  const json: unknown = await res.json();
  return json as T;
}

const STALE = 5 * 60 * 1000;

export const homeQuery = () =>
  queryOptions({
    queryKey: ["home"],
    queryFn: () => api<{ data: HomeData }>("/home").then((r) => r.data),
    staleTime: STALE,
  });

export const releasesQuery = () =>
  queryOptions({
    queryKey: ["lancamentos"],
    queryFn: () => api<{ data: { animes: AnimeItem[] } }>("/animes/lancamentos").then((r) => r.data.animes),
    staleTime: STALE,
  });

export type Kind = "animes" | "filmes" | "todos";

async function fetchList(kind: "animes" | "filmes", page: number, genre?: string) {
  return api<ListData>(kind === "animes" ? "/animes" : "/animes/filmes", { page, genre });
}

export const listQuery = (kind: Kind, page: number, genre?: string) =>
  queryOptions({
    queryKey: ["list", kind, page, genre ?? ""],
    queryFn: async (): Promise<ListData> => {
      if (kind !== "todos") return fetchList(kind, page, genre);
      const [a, f] = await Promise.all([fetchList("animes", page, genre), fetchList("filmes", page, genre)]);
      const genres = Array.from(new Set([...(a.meta.genres ?? []), ...(f.meta.genres ?? [])]));
      return {
        data: [...a.data, ...f.data],
        meta: {
          current_page: page,
          last_page: Math.max(a.meta.last_page, f.meta.last_page),
          per_page: a.meta.per_page + f.meta.per_page,
          total: a.meta.total + f.meta.total,
          genres,
        },
      };
    },
    staleTime: STALE,
  });

export const searchQuery = (q: string, page: number) =>
  queryOptions({
    queryKey: ["search", q, page],
    queryFn: () => api<Partial<ListData> & { data: AnimeItem[] }>("/animes/pesquisar", { q, page }),
    staleTime: STALE,
    enabled: q.trim().length > 0,
  });

export const animeQuery = (id: string) =>
  queryOptions({
    queryKey: ["anime", id],
    queryFn: () => api<{ data: AnimeDetail }>(`/anime/${id}`).then((r) => r.data),
    staleTime: STALE,
  });

export const episodeQuery = (id: string) =>
  queryOptions({
    queryKey: ["episode", id],
    queryFn: () => api<{ data: EpisodeData }>(`/episode/${id}`).then((r) => r.data),
    staleTime: STALE,
  });

export function audioMatches(audio: string | null | undefined, lang: string) {
  if (!lang || lang === "todos") return true;
  const a = (audio ?? "").toLowerCase();
  return lang === "dublado" ? a.includes("dub") : a.includes("leg") || a.includes("sub");
}

export const yearOf = (d?: string | null) => (d ? d.slice(0, 4) : "");

export const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.betteranime.ofc.com";
export const PRIVACY = "https://sakueaffsakura-sys.github.io/betteranimepainel/privacidade.html";
