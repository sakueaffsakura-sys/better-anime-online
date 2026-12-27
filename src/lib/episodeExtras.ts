import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import type { Intro } from "./api";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

const IntroRow = z.object({ start_sec: z.number(), end_sec: z.number() }).nullable();

/** Abertura marcada no painel para o anime (tabela anime_intros), usada quando a API não informa. */
export const manualIntroQuery = (animePath: string) =>
  queryOptions({
    queryKey: ["intro", animePath],
    queryFn: async (): Promise<Intro | null> => {
      const { data, error } = await supabase()
        .from("anime_intros")
        .select("start_sec,end_sec")
        .eq("anime_path", animePath)
        .limit(1)
        .maybeSingle();
      if (error) return null;
      const row = IntroRow.safeParse(data);
      return row.success && row.data && row.data.end_sec > row.data.start_sec
        ? { start: row.data.start_sec, end: row.data.end_sec }
        : null;
    },
    staleTime: 30 * 60 * 1000,
  });

const RatingRow = z.object({ rating: z.number() }).nullable();

/** Não gostei (-1) / Gostei (1) / Amei (2), na mesma tabela do app. Tocar de novo tira a nota. */
export function useEpisodeRating(episodeKey: string, animePath: string, animeTitle: string) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const key = ["rating", episodeKey, userId ?? ""];

  const rating = useQuery({
    queryKey: key,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("episode_ratings")
        .select("rating")
        .eq("episode_key", episodeKey)
        .eq("user_id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      const row = RatingRow.safeParse(data);
      return row.success && row.data ? row.data.rating : null;
    },
  });

  const rate = async (value: number) => {
    if (!userId) {
      toast.info("Entre na sua conta para avaliar o episódio.");
      void navigate({ to: "/login" });
      return;
    }
    const old = rating.data ?? null;
    const next = old === value ? null : value;
    qc.setQueryData(key, next);
    const sb = supabase();
    const { error } =
      next === null
        ? await sb
            .from("episode_ratings")
            .delete()
            .eq("episode_key", episodeKey)
            .eq("user_id", userId)
        : await sb
            .from("episode_ratings")
            .upsert(
              {
                user_id: userId,
                episode_key: episodeKey,
                anime_path: animePath.slice(0, 120),
                anime_title: animeTitle.slice(0, 160),
                rating: next,
              },
              { onConflict: "user_id,episode_key" },
            );
    if (error) {
      qc.setQueryData(key, old);
      toast.error("Não foi possível salvar a avaliação.");
    }
  };

  return { rating: userId ? (rating.data ?? null) : null, rate };
}

const MediaRow = z.object({
  id: z.number(),
  season: z.number(),
  number: z.number(),
  audio: z.string(),
  kind: z.enum(["video", "embed", "partner", "pcloud"]).catch("video"),
  url: z.string(),
});
export type CustomMedia = z.infer<typeof MediaRow>;

/** Players próprios cadastrados no painel (aba Mídias) para os episódios deste anime. */
export const customMediaQuery = (animeId: string) =>
  queryOptions({
    queryKey: ["custom-media", animeId],
    queryFn: async (): Promise<CustomMedia[]> => {
      const { data, error } = await supabase()
        .from("episode_media")
        .select("id,season,number,audio,kind,url")
        .eq("anime_id", animeId)
        .limit(2000);
      if (error) return [];
      const rows = z.array(MediaRow).safeParse(data ?? []);
      return rows.success
        ? rows.data.filter((r) => r.kind === "partner" || r.url.startsWith("https://"))
        : [];
    },
    staleTime: 60 * 1000,
  });

// pCloud: o painel guarda o link compartilhado (arquivo, ou pasta + "#fileid=N"). O endereço do vídeo é
// pedido ao pCloud aqui, pelo navegador de quem assiste, porque o pCloud amarra esse endereço ao IP de quem pediu.
// Contas dos EUA respondem em api.pcloud.com e da Europa em eapi.pcloud.com: tentamos as duas.
const PC_API = ["https://api.pcloud.com", "https://eapi.pcloud.com"];
const PcDownload = z.object({
  result: z.number(),
  hosts: z.array(z.string()).optional(),
  path: z.string().optional(),
});

export function pcloudRef(url: string): { code: string; fileid: string | null } | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !/(^|\.)pcloud\.(link|com)$/i.test(u.hostname)) return null;
    const code = u.searchParams.get("code");
    if (!code || !/^[A-Za-z0-9_-]{6,80}$/.test(code)) return null;
    const fileid = /fileid=(\d+)/.exec(u.hash)?.[1] ?? u.searchParams.get("fileid");
    return { code, fileid: fileid && /^\d+$/.test(fileid) ? fileid : null };
  } catch {
    return null;
  }
}

/** Vídeo do pCloud pronto para tocar. HLS (pasta com .m3u8 e pedaços) vem pelo servidor do site. */
export type PcloudVideo = {
  url: string;
  hls: boolean;
  segments: { have: number; total: number; haveSecs: number; totalSecs: number } | null;
};

const isM3u8 = (url: string) => {
  try {
    return /\.m3u8$/i.test(decodeURIComponent(new URL(url).pathname));
  } catch {
    return false;
  }
};

/** Playlist M3U8 da pasta pelo servidor do site; lê quantos pedaços já estão no pCloud. */
async function pcloudHls(code: string, fileid: string | null): Promise<PcloudVideo | null> {
  const url = `/api/pcloud/hls?code=${encodeURIComponent(code)}${fileid ? `&fileid=${fileid}` : ""}`;
  const res = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return null;
  const m = /^(\d+)\/(\d+)$/.exec(res.headers.get("x-hls-segments") ?? "");
  const s = /^(\d+)\/(\d+)$/.exec(res.headers.get("x-hls-seconds") ?? "");
  const segments = m
    ? { have: Number(m[1]), total: Number(m[2]), haveSecs: Number(s?.[1] ?? 0), totalSecs: Number(s?.[2] ?? 0) }
    : null;
  return { url, hls: true, segments };
}

export const pcloudQuery = (shareUrl: string | null) =>
  queryOptions({
    queryKey: ["pcloud", shareUrl],
    queryFn: async (): Promise<PcloudVideo> => {
      const ref = shareUrl ? pcloudRef(shareUrl) : null;
      if (!ref) throw new Error("Link do pCloud inválido.");
      const direct = await pcloudDirect(ref.code, ref.fileid);
      if (direct && !isM3u8(direct)) return { url: direct, hls: false, segments: null };
      // M3U8, ou link de pasta sem arquivo escolhido: tenta o vídeo HLS da pasta.
      const hls = await pcloudHls(ref.code, ref.fileid);
      if (hls) return hls;
      throw new Error("Vídeo do pCloud indisponível agora.");
    },
    enabled: !!shareUrl,
    // O endereço vale por algumas horas; pedimos de novo a cada play.
    staleTime: 0,
    gcTime: 60 * 1000,
    retry: 1,
  });

/** Link direto de um arquivo (pedido pelo navegador de quem assiste: o pCloud amarra o link ao IP). */
async function pcloudDirect(code: string, fileid: string | null): Promise<string | null> {
  for (const host of PC_API) {
    const u = new URL(`${host}/getpublinkdownload`);
    u.searchParams.set("code", code);
    if (fileid) u.searchParams.set("fileid", fileid);
    // Sem referer: links do pCloud recusam pedido vindo de outro site (erro 7010).
    const res = await fetch(u, { cache: "no-store", referrerPolicy: "no-referrer" }).catch(
      () => null,
    );
    const j = PcDownload.safeParse(await res?.json().catch(() => null));
    if (!j.success) continue;
    const { result, hosts, path } = j.data;
    if (result === 0 && hosts?.length && path) return `https://${hosts[0]}${path}`;
    // 7001/7002 = link não existe nesta região; outro erro (ex.: tráfego do mês acabou) não muda na outra.
    if (result !== 7001 && result !== 7002) break;
  }
  return null;
}

// Players dos parceiros (CineVS, SushiAnimes): o link é pedido na hora do play, então nunca expira.
// A SushiAnimes só entrega o vídeo com o Referer do site deles; o navegador não deixa mandar esse
// cabeçalho, então o vídeo passa pelo nosso servidor (/api/stream), sem abrir o site deles.
const PARTNER_FN = "https://rexhwwqjmblsmwfyfnwo.supabase.co/functions/v1/partner-resolve";
const Resolved = z.object({ kind: z.string(), url: z.string(), referer: z.string().optional() });

export const partnerQuery = (mediaId: number | null) =>
  queryOptions({
    queryKey: ["partner", mediaId],
    queryFn: async (): Promise<{ url: string; hls: boolean }> => {
      const res = await fetch(`${PARTNER_FN}?id=${mediaId}`, { cache: "no-store" });
      const parsed = Resolved.safeParse(await res.json().catch(() => null));
      if (!res.ok || !parsed.success || !parsed.data.url.startsWith("https://"))
        throw new Error("Player do parceiro indisponível agora.");
      const { kind, url, referer } = parsed.data;
      const hls = kind === "hls" || url.includes(".m3u8");
      return { url: referer && !hls ? `/api/stream?u=${encodeURIComponent(url)}` : url, hls };
    },
    enabled: mediaId !== null,
    staleTime: 0,
    gcTime: 60 * 1000,
    retry: 1,
  });
