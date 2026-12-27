import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { animeQuery, buildSources, episodeQuery, titleOf, variantsQuery, type Stream, type VideoSource } from "./api";
import { customMediaQuery, partnerQuery, pcloudQuery } from "./episodeExtras";

export type Choice = {
  label: string;
  kind: "api" | "video" | "embed" | "partner" | "pcloud";
  url: string;
  mediaId: number | null;
  qualities: string[];
  chapters: Stream["chapters"];
  // pCloud: o player que ele substituiu no mesmo idioma, usado se o pCloud falhar (ex.: tráfego do mês acabou).
  fallback?: Choice;
};

export const labelOf = (audio: string) => (audio.toLowerCase().startsWith("dub") ? "Dublado" : audio.toLowerCase().startsWith("leg") ? "Legendado" : "Original");

/**
 * Tudo o que o player precisa de um episódio: a obra, a lista de episódios, os idiomas (API + players do painel)
 * e as fontes do idioma escolhido. Usado na página do episódio e nas salas.
 */
export function useEpisodeStream(animeId: string, episodeId: string, lang: string) {
  const anime = useQuery(animeQuery(animeId));
  const episode = useQuery(episodeQuery(episodeId));

  const ordered = useMemo(
    () => (anime.data?.episodes ?? []).toSorted((a, b) => a.season - b.season || a.number - b.number),
    [anime.data],
  );
  const index = ordered.findIndex((e) => e.id === episodeId);
  const current = ordered[index];
  const prev = index > 0 ? ordered[index - 1] : undefined;
  const next = index >= 0 ? ordered[index + 1] : undefined;
  const season = current?.season ?? episode.data?.season ?? 1;
  const number = current?.number ?? episode.data?.number ?? 1;

  // Idiomas: os da API e os players próprios do painel (aba Mídias); o do painel vence no mesmo idioma.
  const custom = useQuery(customMediaQuery(animeId));
  const choices = useMemo<Choice[]>(() => {
    const list: Choice[] = (episode.data?.streams ?? [])
      .filter((s) => !s.is_offline && s.url.startsWith("https://"))
      .map((s) => ({ label: labelOf(s.audio), kind: "api", url: s.url, mediaId: null, qualities: s.qualities ?? [], chapters: s.chapters ?? null }));
    for (const m of custom.data ?? []) {
      if (m.season !== season || m.number !== number) continue;
      const c: Choice = { label: labelOf(m.audio), kind: m.kind, url: m.url, mediaId: m.id, qualities: [], chapters: null };
      const i = list.findIndex((x) => x.label === c.label);
      const old = i >= 0 ? list[i] : undefined;
      if (old && c.kind === "pcloud") c.fallback = old;
      if (i >= 0) list[i] = c;
      else list.push(c);
    }
    return list;
  }, [episode.data, custom.data, season, number]);
  const picked = choices.find((c) => c.label === lang) ?? choices[0];
  const pcloud = useQuery(pcloudQuery(picked?.kind === "pcloud" ? picked.url : null));
  // Se o pCloud não entregar o vídeo, volta para o player da API/parceiro do mesmo idioma.
  const stream = picked?.kind === "pcloud" && pcloud.isError && picked.fallback ? picked.fallback : picked;
  // Qualidades do vídeo escolhido (uma por fonte), para o player não depender da playlist misturada.
  const variants = useQuery(variantsQuery(stream?.kind === "api" ? stream.url : ""));
  const partner = useQuery(partnerQuery(stream?.kind === "partner" ? stream.mediaId : null));
  const sources = useMemo<VideoSource[]>(() => {
    if (!stream) return [];
    if (stream.kind === "partner") return partner.data ? [{ url: partner.data.url, label: "Padrão", height: 0 }] : [];
    if (stream.kind === "pcloud") return pcloud.data ? [{ url: pcloud.data.url, label: "Padrão", height: 0 }] : [];
    if (stream.kind !== "api") return [{ url: stream.url, label: "Padrão", height: 0 }];
    return buildSources(stream.url, variants.data ?? []);
  }, [stream, variants.data, partner.data, pcloud.data]);
  const sourcesReady =
    !stream ||
    (stream.kind === "partner" ? !partner.isPending : stream.kind === "pcloud" ? !pcloud.isPending : stream.kind !== "api" || variants.isFetched);
  const waiting = (!episode.data && !episode.error) || custom.isPending;

  const title = anime.data ? titleOf(anime.data.hero.titles) : episode.data ? titleOf(episode.data.anime.titles) : "";
  const poster = anime.data?.hero.poster_src ?? episode.data?.anime.poster_src ?? "";
  const movie = anime.data?.format === "movie";

  return {
    anime,
    episode,
    ordered,
    current,
    prev,
    next,
    season,
    number,
    choices,
    picked,
    stream,
    sources,
    sourcesReady,
    waiting,
    pcloudFailed: stream?.kind === "pcloud" && pcloud.isError,
    // Vídeo HLS do pCloud ainda sendo enviado: quantos pedaços já estão lá (o player toca até onde tem).
    pcloudSegments: stream?.kind === "pcloud" ? (pcloud.data?.segments ?? null) : null,
    title,
    poster,
    movie,
  };
}
