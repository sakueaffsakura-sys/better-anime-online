import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { animeQuery } from "@/lib/api";

// Filmes vêm da API com duração em texto ("1h 59min") e temporada null; a página não pode quebrar.
const movie = {
  data: {
    hero: {
      id: "NVIjEJ6m9fy",
      titles: { US: "The Apothecary Diaries: The Late Lady's Treasure" },
      runtime: "1h 59min",
      score: "8.1",
      genres: ["Drama"],
      first_episode: { id: "ep1", season: null, number: 1 },
    },
    seasons: [],
    episodes: [{ id: "ep1", title: "Filme", season: null, number: 1 }],
    recommendations: { items: [] },
    format: "movie",
  },
};

afterEach(() => vi.unstubAllGlobals());

describe("catálogo", () => {
  it("aceita filme com duração em texto e temporada nula", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(movie), { status: 200 })));
    const data = await new QueryClient().fetchQuery(animeQuery("NVIjEJ6m9fy"));
    expect(data.hero.runtime).toBe(119);
    expect(data.hero.score).toBeNull();
    expect(data.hero.first_episode).toEqual({ id: "ep1", season: 1, number: 1 });
    expect(data.episodes[0]?.season).toBe(1);
  });
});
