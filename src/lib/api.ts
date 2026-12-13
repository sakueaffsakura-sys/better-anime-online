import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

const BASE = "https://rexhwwqjmblsmwfyfnwo.supabase.co/functions/v1/anime-api";

// Respostas validadas com zod: campos ausentes ou nulos viram opcionais, campos extras são mantidos.
// Campos com tipo diferente do esperado viram null em vez de derrubar a página inteira.
const str = z.string().nullish().catch(null);
const num = z.number().nullish().catch(null);
const id = z.union([z.string(), z.number()]).transform(String);

// Duração: número em minutos ou texto da API ("1h 59min", "49min") → minutos.
const runtime = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((v) => {
    if (typeof v === "number") return v;
    if (!v) return null;
    const h = /(\d+)\s*h/i.exec(v)?.[1];
    const m = /(\d+)\s*min/i.exec(v)?.[1];
    const total = (h ? Number(h) * 60 : 0) + (m ? Number(m) : 0);
    return total || (/^\d+$/.test(v.trim()) ? Number(v) : null);
  })
  .catch(null);

const TitlesSchema = z.looseObject({ BR: str, JP: str, US: str });

const AnimeItemSchema = z.looseObject({
  id,
  titles: TitlesSchema.catch({}),
  audio: str,
  poster_src: str,
  poster_srcset: str,
  backdrop_src: str,
  still_src: str,
  status: str,
  published_at: str,
  last_episode_at: str,
  most_liked: z.boolean().nullish().catch(null),
  season: num,
  number: num,
  created_at: str,
  synopsis: str,
  runtime,
  genres: z.array(z.string()).nullish().catch(null),
  episodes_count: num,
  next_air: z.looseObject({ date: str, time: str, is_new_season: z.boolean().nullish().catch(null) }).nullish().catch(null),
});

const items = z.array(AnimeItemSchema).catch([]);

const CarouselSchema = z.looseObject({ key: z.string(), title: z.string(), sub: str, items });

// "hero" vem como { title, sub, items: [...] } (versões antigas mandavam a lista direto).
const HeroSchema = z
  .union([items, z.looseObject({ items })])
  .catch([])
  .transform((h) => (Array.isArray(h) ? h : h.items));

const HomeSchema = z.object({
  data: z.looseObject({ hero: HeroSchema, carousels: z.array(CarouselSchema).catch([]) }),
});

const MetaSchema = z.looseObject({
  current_page: z.number().catch(1),
  last_page: z.number().catch(1),
  per_page: z.number().catch(30),
  total: z.number().catch(0),
  genres: z.array(z.string()).nullish(),
});

const ListSchema = z.looseObject({
  data: items,
  meta: MetaSchema.catch({ current_page: 1, last_page: 1, per_page: 30, total: 0 }),
});

const EpisodeSchema = z.looseObject({
  id,
  title: str,
  audio: str,
  season: z.number().catch(1),
  number: z.number().catch(1),
  still_src: str,
  synopsis: str,
  created_at: str,
});

const DetailSchema = z.object({
  data: z.looseObject({
    hero: AnimeItemSchema.extend({
      trailer: str,
      age_rating: str,
      score: num,
      // Filmes vêm com season null.
      first_episode: z.looseObject({ id, season: z.number().catch(1), number: z.number().catch(1) }).nullish().catch(null),
    }),
    seasons: z.array(z.looseObject({ number: z.number().catch(1), title: str })).catch([]),
    episodes: z.array(EpisodeSchema).catch([]),
    recommendations: z.looseObject({ items }).nullish().catch(null),
    relations: z.looseObject({ items }).nullish().catch(null),
    format: str,
  }),
});

// Capítulos do vídeo (a abertura pode vir como "Abertura", "Opening", "OP" ou "Intro").
const when = z.union([z.number(), z.string()]).nullish();
const ChapterSchema = z.looseObject({
  title: str, name: str, type: str, label: str, kind: str,
  start: when, start_time: when, startTime: when, from: when, begin: when, time: when,
  end: when, end_time: when, endTime: when, to: when, finish: when, stop: when,
});

const StreamSchema = z.looseObject({
  audio: z.string().catch(""),
  url: z.string(),
  qualities: z.array(z.string()).nullish(),
  is_offline: z.boolean().nullish(),
  chapters: z.array(ChapterSchema.catch({})).nullish().catch(null),
});

const EpisodeDataSchema = z.object({
  data: z.looseObject({
    id,
    title: str,
    season: z.number().catch(1),
    number: z.number().catch(1),
    anime: z.looseObject({ id, titles: TitlesSchema.catch({}), poster_src: str }),
    streams: z.array(StreamSchema).catch([]),
    nextEpisode: z.looseObject({ id, season: z.number().catch(1), number: z.number().catch(1), title: str }).nullish().catch(null),
  }),
});

const ReleasesSchema = z.object({ data: z.looseObject({ animes: items }) });

export type Titles = z.infer<typeof TitlesSchema>;
export type AnimeItem = z.infer<typeof AnimeItemSchema>;
export type Carousel = z.infer<typeof CarouselSchema>;
export type HomeData = z.infer<typeof HomeSchema>["data"];
export type ListMeta = z.infer<typeof MetaSchema>;
export type ListData = z.infer<typeof ListSchema>;
export type Episode = z.infer<typeof EpisodeSchema>;
export type AnimeDetail = z.infer<typeof DetailSchema>["data"];
export type Stream = z.infer<typeof StreamSchema>;
type Chapter = z.infer<typeof ChapterSchema>;

export type Intro = { start: number; end: number };

const INTRO_NAME = /(abertura|opening|\bop\b|intro)/i;

// Segundos a partir de número (s ou ms) ou texto "mm:ss" — igual ao app.
function seconds(values: (number | string | null | undefined)[]): number | null {
  for (const v of values) {
    if (v === null || v === undefined || v === "") continue;
    let n: number | null = null;
    if (typeof v === "number") n = v;
    else if (v.includes(":")) n = v.split(":").reduce((acc, part) => acc * 60 + Number(part), 0);
    else n = Number(v);
    if (Number.isFinite(n) && n >= 0) return n > 20000 ? n / 1000 : n;
  }
  return null;
}

/** Abertura do stream pelos capítulos da API (mesmas regras do app); null se não houver. */
export function introOf(chapters: Chapter[] | null | undefined): Intro | null {
  if (!chapters?.length) return null;
  const list = chapters
    .slice(0, 50)
    .map((c) => ({
      name: c.title || c.name || c.type || c.label || c.kind || "",
      start: seconds([c.start, c.start_time, c.startTime, c.from, c.begin, c.time]),
      end: seconds([c.end, c.end_time, c.endTime, c.to, c.finish, c.stop]),
    }))
    .filter((c): c is { name: string; start: number; end: number | null } => c.start !== null)
    .toSorted((a, b) => a.start - b.start);
  const i = list.findIndex((c) => INTRO_NAME.test(c.name));
  const ch = list[i];
  if (!ch) return null;
  const end = ch.end ?? list[i + 1]?.start;
  if (end === undefined || end <= ch.start || end - ch.start > 240 || end - ch.start < 5) return null;
  return { start: ch.start, end };
}
export type EpisodeData = z.infer<typeof EpisodeDataSchema>["data"];

export class NotFoundError extends Error {
  constructor() {
    super("Não encontramos este título. Ele pode ter sido removido do catálogo.");
    this.name = "NotFoundError";
  }
}

// Não repete pedidos de algo que não existe; outros erros tentam mais 2 vezes.
export const retryUnlessNotFound = (count: number, error: Error) => !(error instanceof NotFoundError) && count < 2;

export const titleOf = (t?: Titles | null) => t?.BR ?? t?.US ?? t?.JP ?? "Sem título";

async function api<S extends z.ZodType>(
  schema: S,
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<z.output<S>> {
  const url = new URL(BASE);
  url.searchParams.set("path", path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString());
  if (res.status === 404) throw new NotFoundError();
  if (!res.ok) throw new Error(`O catálogo Better Anime não respondeu (${res.status})`);
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success) throw new Error("O catálogo respondeu em um formato inesperado.");
  return parsed.data;
}

const STALE = 5 * 60 * 1000;

export const homeQuery = () =>
  queryOptions({
    queryKey: ["home"],
    queryFn: () => api(HomeSchema, "/home").then((r) => r.data),
    staleTime: STALE,
  });

export const releasesQuery = () =>
  queryOptions({
    queryKey: ["lancamentos"],
    queryFn: () => api(ReleasesSchema, "/animes/lancamentos").then((r) => r.data.animes),
    staleTime: STALE,
  });

export type Kind = "animes" | "filmes" | "todos";

function fetchList(kind: "animes" | "filmes", page: number, genre?: string, audio?: string) {
  return api(ListSchema, kind === "animes" ? "/animes" : "/animes/filmes", { page, genre, audio });
}

// audio: "legendado" | "dublado" (filtro feito pela própria API).
export const listQuery = (kind: Kind, page: number, genre?: string, audio?: string) =>
  queryOptions({
    queryKey: ["list", kind, page, genre ?? "", audio ?? ""],
    queryFn: async (): Promise<ListData> => {
      if (kind !== "todos") return fetchList(kind, page, genre, audio);
      const [a, f] = await Promise.all([fetchList("animes", page, genre, audio), fetchList("filmes", page, genre, audio)]);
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
    queryFn: () => api(ListSchema, "/animes/pesquisar", { q, page }),
    staleTime: STALE,
    enabled: q.trim().length > 0,
  });

export const animeQuery = (animeId: string) =>
  queryOptions({
    queryKey: ["anime", animeId],
    queryFn: () => api(DetailSchema, `/anime/${animeId}`).then((r) => r.data),
    staleTime: STALE,
  });

export const episodeQuery = (episodeId: string) =>
  queryOptions({
    queryKey: ["episode", episodeId],
    queryFn: () => api(EpisodeDataSchema, `/episode/${episodeId}`).then((r) => r.data),
    // Links de vídeo expiram: busca de novo depois de 1 minuto.
    staleTime: 60 * 1000,
  });

// Qualidades de um vídeo (lidas da playlist HLS pela função do Supabase; o servidor de vídeo não libera CORS).
const VariantsSchema = z.object({
  data: z.object({
    variants: z
      .array(z.looseObject({ url: z.string(), height: z.number().catch(0), codecs: z.string().catch(""), bandwidth: z.number().catch(0) }))
      .catch([]),
  }),
});
export type Variant = z.infer<typeof VariantsSchema>["data"]["variants"][number];

export const variantsQuery = (src: string) =>
  queryOptions({
    queryKey: ["variants", src],
    queryFn: () => api(VariantsSchema, "/variants", { src }).then((r) => r.data.variants),
    staleTime: 60 * 1000,
    retry: 1,
    enabled: src.startsWith("https://"),
  });

export type VideoSource = { url: string; label: string; height: number };

// 720p primeiro, depois 1080p, depois o resto.
const rank = (h: number) => (h === 720 ? 0 : h === 1080 ? 1 : 2 + Math.abs(720 - h) / 10000);

function playable(codecs: string) {
  if (typeof document === "undefined") return false;
  const video = codecs.split(",").find((c) => !c.startsWith("mp4a")) ?? "";
  if (!video) return true;
  return document.createElement("video").canPlayType(`video/mp4; codecs="${video}"`) !== "";
}

/**
 * Ordem das fontes do player: H.264 primeiro (funciona em qualquer aparelho), depois AV1 (se o navegador
 * tocar AV1) e por último a playlist original. O player nativo do Chrome falha quando a playlist original
 * mistura AV1 e H.264, então cada fonte aqui é uma qualidade só; se uma falhar, o player passa para a próxima.
 */
export function buildSources(master: string, variants: Variant[]): VideoSource[] {
  const ok = variants.filter((v) => v.url.startsWith("https://") && playable(v.codecs));
  const avc = ok.filter((v) => v.codecs.startsWith("avc1")).toSorted((a, b) => b.height - a.height);
  const others = ok.filter((v) => !v.codecs.startsWith("avc1"));
  const rest = others.toSorted((a, b) => rank(a.height) - rank(b.height));
  const heights = new Set(avc.map((v) => v.height));
  const list: VideoSource[] = [
    ...avc.map((v) => ({ url: v.url, label: v.height ? `${v.height}p` : "Padrão", height: v.height })),
    ...rest.map((v) => ({
      url: v.url,
      label: v.height ? `${v.height}p${heights.has(v.height) ? " (economiza dados)" : ""}` : "Alternativa",
      height: v.height,
    })),
  ];
  return [...list, { url: master, label: "Automático", height: 0 }];
}

export function audioMatches(audio: string | null | undefined, lang: string) {
  if (!lang || lang === "todos") return true;
  const a = (audio ?? "").toLowerCase();
  return lang === "dublado" ? a.includes("dub") : a.includes("leg") || a.includes("sub");
}

export const yearOf = (d?: string | null) => (d ? d.slice(0, 4) : "");

export const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.betteranime.ofc.com";
export const PRIVACY = "https://sakueaffsakura-sys.github.io/betteranimepainel/privacidade.html";
