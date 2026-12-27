import { afterEach, describe, expect, it, vi } from "vitest";
import { pcloudPlaylist, pcloudSegment } from "@/lib/pcloudProxy";

// Pasta igual à do pCloud de verdade: "Filme/1080p/" com o playlist e só parte dos pedaços (falta o 0003).
const FILES: Record<string, number> = {
  "Filme_0000.ts": 100,
  "Filme_0001.ts": 101,
  "Filme_0002.ts": 102,
  "Filme_0004.ts": 104,
  "Filme.m3u8": 900,
};
const PLAYLIST = [
  "#EXTM3U",
  "#EXT-X-VERSION:6",
  "#EXT-X-TARGETDURATION:10",
  "#EXT-X-MEDIA-SEQUENCE:0",
  "#EXT-X-PLAYLIST-TYPE:VOD",
  "#EXT-X-INDEPENDENT-SEGMENTS",
  ...[0, 1, 2, 3, 4].flatMap((i) => ["#EXTINF:10.000000,", `Filme_000${i}.ts`]),
  "#EXTINF:8.333333,",
  "Filme_0005.ts",
  "#EXT-X-ENDLIST",
].join("\n");

function fakePcloud(code: string) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes("/rest/v1/episode_media")) return Response.json(url.includes(code) ? [{ id: 1 }] : []);
    if (url.includes("/showpublink")) {
      const contents = Object.entries(FILES).map(([name, fileid]) => ({ name, fileid, isfolder: false }));
      return Response.json({ result: 0, metadata: { name: "Filme", isfolder: true, contents: [{ name: "1080p", isfolder: true, contents }] } });
    }
    if (url.includes("/getpublinkdownload")) {
      const id = new URL(url).searchParams.get("fileid");
      return Response.json({ result: 0, hosts: ["c1.pcloud.com"], path: `/dl/${id}` });
    }
    if (url.endsWith("/dl/900")) return new Response(PLAYLIST);
    if (url.includes("/dl/")) return new Response("pedaço", { status: 200, headers: { "content-type": "application/octet-stream", "content-length": "6" } });
    return new Response("?", { status: 404 });
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("pCloud HLS pelo servidor do site", () => {
  it("troca os pedaços por endereços do site e corta no primeiro que falta", async () => {
    vi.stubGlobal("fetch", fakePcloud("ABCDEF123"));
    const res = await pcloudPlaylist(new Request("https://site.test/api/pcloud/hls?code=ABCDEF123&fileid=900"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/vnd.apple.mpegurl");
    expect(res.headers.get("x-hls-segments")).toBe("3/6");
    expect(res.headers.get("x-hls-seconds")).toBe("30/58");
    const body = await res.text();
    expect(body).toContain("/api/pcloud/seg?code=ABCDEF123&fileid=100");
    expect(body).toContain("/api/pcloud/seg?code=ABCDEF123&fileid=102");
    expect(body).not.toContain("fileid=104"); // depois do buraco não toca
    expect(body.trim().endsWith("#EXT-X-ENDLIST")).toBe(true);
    expect(body.match(/#EXTINF/g)).toHaveLength(3);
  });

  it("acha o playlist sozinho quando o link é da pasta", async () => {
    vi.stubGlobal("fetch", fakePcloud("PASTA12345"));
    const res = await pcloudPlaylist(new Request("https://site.test/api/pcloud/hls?code=PASTA12345"));
    expect(res.status).toBe(200);
  });

  it("recusa link do pCloud que não está num player do painel", async () => {
    vi.stubGlobal("fetch", fakePcloud("OUTRO99999"));
    const res = await pcloudPlaylist(new Request("https://site.test/api/pcloud/hls?code=NAOCADASTRADO&fileid=900"));
    expect(res.status).toBe(403);
  });

  it("repassa o pedaço como vídeo", async () => {
    vi.stubGlobal("fetch", fakePcloud("SEGCODE123"));
    const res = await pcloudSegment(new Request("https://site.test/api/pcloud/seg?code=SEGCODE123&fileid=101"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("video/mp2t");
    expect(await res.text()).toBe("pedaço");
  });
});
