import { z } from "zod";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase";

// Vídeo M3U8 (HLS) guardado numa pasta pública do pCloud.
// No pCloud cada pedaço (.ts) tem um link próprio, os links valem por algumas horas e os servidores de
// arquivo do pCloud não liberam o navegador para ler o vídeo direto (sem CORS). Então o servidor do site:
//  - /api/pcloud/hls  lê a pasta, baixa o playlist e troca o nome de cada pedaço pelo endereço abaixo;
//  - /api/pcloud/seg  pede o link do pedaço ao pCloud e repassa o vídeo (com Range), sem guardar nada.
// Só funciona para links do pCloud cadastrados num player do painel (não vira um repasse aberto).

const API = ["https://api.pcloud.com", "https://eapi.pcloud.com"];
const CODE = /^[A-Za-z0-9_-]{6,80}$/;
const FILEID = /^\d{1,20}$/;

const Download = z.object({ result: z.number(), hosts: z.array(z.string()).optional(), path: z.string().optional() });
type PcNode = { name: string; isfolder?: boolean | undefined; fileid?: number | undefined; contents?: PcNode[] | undefined };
const PcNodeSchema: z.ZodType<PcNode> = z.lazy(() =>
  z.object({ name: z.string(), isfolder: z.boolean().optional(), fileid: z.number().optional(), contents: z.array(PcNodeSchema).optional() }),
);
const Listing = z.object({ result: z.number(), metadata: PcNodeSchema.optional() });

type Tree = { byPath: Map<string, string>; pathOf: Map<string, string>; playlists: string[] };

const linkCache = new Map<string, { url: string; at: number }>();
const treeCache = new Map<string, { tree: Tree; at: number }>();
const allowCache = new Map<string, { ok: boolean; at: number }>();
const LINK_TTL = 30 * 60_000;
const TREE_TTL = 3 * 60_000;

function trim<K, V>(m: Map<K, V>, max: number) {
  if (m.size > max) m.clear();
}

/** O link do pCloud está num player do painel? (guardado por 10 min) */
async function allowed(code: string): Promise<boolean> {
  const hit = allowCache.get(code);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.ok;
  const u = `${SUPABASE_URL}/rest/v1/episode_media?select=id&kind=eq.pcloud&url=like.*${encodeURIComponent(code)}*&limit=1`;
  const r = await fetch(u, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }).catch(() => null);
  const rows = z.array(z.object({ id: z.number() })).safeParse(await r?.json().catch(() => null));
  const ok = rows.success && rows.data.length > 0;
  trim(allowCache, 500);
  allowCache.set(code, { ok, at: Date.now() });
  return ok;
}

/** Link direto de um arquivo da pasta (pedido pelo servidor, que é quem vai baixar). */
async function direct(code: string, fileid: string, fresh = false): Promise<string | null> {
  const key = `${code}:${fileid}`;
  const hit = linkCache.get(key);
  if (!fresh && hit && Date.now() - hit.at < LINK_TTL) return hit.url;
  for (const host of API) {
    const r = await fetch(`${host}/getpublinkdownload?code=${code}&fileid=${fileid}`, { cache: "no-store" }).catch(() => null);
    const j = Download.safeParse(await r?.json().catch(() => null));
    if (!j.success) continue;
    const { result, hosts, path } = j.data;
    if (result === 0 && hosts?.length && path) {
      const url = `https://${hosts[0]}${path}`;
      trim(linkCache, 5000);
      linkCache.set(key, { url, at: Date.now() });
      return url;
    }
    if (result !== 7001 && result !== 7002) return null; // 7001/7002: o link é da outra região do pCloud
  }
  return null;
}

/** Todos os arquivos da pasta compartilhada: caminho → id, id → caminho e os playlists (.m3u8). */
async function tree(code: string): Promise<Tree | null> {
  const hit = treeCache.get(code);
  if (hit && Date.now() - hit.at < TREE_TTL) return hit.tree;
  for (const host of API) {
    const r = await fetch(`${host}/showpublink?code=${code}`, { cache: "no-store" }).catch(() => null);
    const j = Listing.safeParse(await r?.json().catch(() => null));
    if (!j.success) continue;
    if (j.data.result !== 0 || !j.data.metadata) {
      if (j.data.result === 7001 || j.data.result === 7002) continue;
      return null;
    }
    const t: Tree = { byPath: new Map(), pathOf: new Map(), playlists: [] };
    const walk = (n: PcNode, dir: string) => {
      if (n.isfolder) {
        for (const c of n.contents ?? []) walk(c, `${dir}${n.name}/`);
        return;
      }
      if (n.fileid === undefined) return;
      const path = `${dir}${n.name}`;
      const id = String(n.fileid);
      t.byPath.set(path, id);
      t.pathOf.set(id, path);
      if (/\.m3u8$/i.test(n.name)) t.playlists.push(path);
    };
    // A pasta compartilhada é a raiz (o nome dela não entra no caminho).
    if (j.data.metadata.isfolder) for (const c of j.data.metadata.contents ?? []) walk(c, "");
    else walk(j.data.metadata, "");
    trim(treeCache, 200);
    treeCache.set(code, { tree: t, at: Date.now() });
    return t;
  }
  return null;
}

/** Caminho de um arquivo citado no playlist, relativo à pasta do playlist (aceita "../" e %20). */
function join(base: string, ref: string): string {
  let rel = (ref.split("?")[0] ?? "").split("#")[0] ?? "";
  try {
    rel = decodeURIComponent(rel);
  } catch {
    // nome com % solto: usa como está
  }
  const parts = (rel.startsWith("/") ? [] : base.split("/").slice(0, -1)).concat(rel.split("/"));
  const out: string[] = [];
  for (const p of parts) {
    if (p === "..") out.pop();
    else if (p && p !== ".") out.push(p);
  }
  return out.join("/");
}

const segUrl = (code: string, id: string) => `/api/pcloud/seg?code=${code}&fileid=${id}`;
const hlsUrl = (code: string, id: string) => `/api/pcloud/hls?code=${code}&fileid=${id}`;

function codeAndId(request: Request): { code: string; fileid: string } | null {
  const q = new URL(request.url).searchParams;
  const code = q.get("code") ?? "";
  const fileid = q.get("fileid") ?? "";
  if (!CODE.test(code) || (fileid && !FILEID.test(fileid))) return null;
  return { code, fileid };
}

const text = (body: string, status: number) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

/** Playlist M3U8 com os pedaços trocados por endereços do site. Corta no primeiro pedaço que falta na pasta. */
export async function pcloudPlaylist(request: Request): Promise<Response> {
  const ref = codeAndId(request);
  if (!ref) return text("link inválido", 400);
  if (!(await allowed(ref.code))) return text("link não cadastrado", 403);
  const t = await tree(ref.code);
  if (!t) return text("pasta do pCloud indisponível", 502);
  // Sem fileid: o playlist mais perto da raiz da pasta.
  const fileid = ref.fileid || t.byPath.get(t.playlists.toSorted((a, b) => a.split("/").length - b.split("/").length)[0] ?? "") || "";
  const path = t.pathOf.get(fileid);
  if (!path || !/\.m3u8$/i.test(path)) return text("playlist não encontrado na pasta", 404);
  const url = await direct(ref.code, fileid);
  if (!url) return text("pCloud não entregou o playlist", 502);
  const res = await fetch(url).catch(() => null);
  const body = res?.ok ? await res.text() : "";
  if (!body.trimStart().startsWith("#EXTM3U")) return text("não é um playlist M3U8", 415);

  const idOf = (ref2: string) => t.byPath.get(join(path, ref2));
  const lines = body.split(/\r?\n/);
  const master = lines.some((l) => l.startsWith("#EXT-X-STREAM-INF") || l.startsWith("#EXT-X-MEDIA:"));
  const out: string[] = [];
  let total = 0;
  let have = 0;
  let secs = 0; // duração de todos os pedaços do playlist
  let haveSecs = 0; // duração do que já está na pasta
  let cut = false;
  let pending: string[] = []; // linhas (#EXTINF etc.) do próximo pedaço
  for (const raw of lines) {
    const line = raw.trim();
    const inf = /^#EXTINF:([\d.]+)/.exec(line);
    if (inf) secs += Number(inf[1]) || 0;
    if (cut) {
      if (line && !line.startsWith("#")) total++;
      continue;
    }
    if (line.startsWith("#")) {
      // URI="…" dentro de tags (áudio, legenda, EXT-X-MAP, chave).
      const tag = line.replace(/URI="([^"]+)"/g, (m, uri: string) => {
        const id = idOf(uri);
        if (!id) return m;
        return `URI="${/\.m3u8$/i.test(uri.split("?")[0] ?? "") ? hlsUrl(ref.code, id) : segUrl(ref.code, id)}"`;
      });
      if (master || line.startsWith("#EXTM3U") || line.startsWith("#EXT-X-VERSION") || line.startsWith("#EXT-X-TARGETDURATION")
        || line.startsWith("#EXT-X-MEDIA-SEQUENCE") || line.startsWith("#EXT-X-PLAYLIST-TYPE") || line.startsWith("#EXT-X-INDEPENDENT")
        || line.startsWith("#EXT-X-MAP") || line.startsWith("#EXT-X-KEY") || line === "#EXT-X-ENDLIST") out.push(tag);
      else pending.push(tag);
      continue;
    }
    if (!line) continue;
    const id = idOf(line);
    if (master) {
      if (id) out.push(hlsUrl(ref.code, id));
      else out.pop(); // variante sem playlist na pasta: tira o #EXT-X-STREAM-INF dela
      continue;
    }
    total++;
    if (!id) {
      // Pedaço ainda não enviado: toca até aqui.
      cut = true;
      pending = [];
      continue;
    }
    have++;
    for (const p of pending) haveSecs += Number(/^#EXTINF:([\d.]+)/.exec(p)?.[1] ?? 0) || 0;
    out.push(...pending, segUrl(ref.code, id));
    pending = [];
  }
  if (cut && !out.includes("#EXT-X-ENDLIST")) out.push("#EXT-X-ENDLIST");
  if (!master && have === 0) return text("os pedaços do vídeo não estão na pasta do pCloud", 422);
  const headers = new Headers({ "content-type": "application/vnd.apple.mpegurl", "cache-control": "private, max-age=60" });
  if (!master) {
    headers.set("x-hls-segments", `${have}/${total}`);
    headers.set("x-hls-seconds", `${Math.round(haveSecs)}/${Math.round(secs)}`);
  }
  return new Response(out.join("\n") + "\n", { status: 200, headers });
}

/** Um pedaço do vídeo (.ts, .m4s, .aac, .vtt…), repassado do pCloud com Range. */
export async function pcloudSegment(request: Request): Promise<Response> {
  const ref = codeAndId(request);
  if (!ref || !ref.fileid) return text("link inválido", 400);
  if (!(await allowed(ref.code))) return text("link não cadastrado", 403);
  const headers = new Headers({ "User-Agent": "Mozilla/5.0" });
  const range = request.headers.get("range");
  if (range) headers.set("Range", range);
  let up: Response | null = null;
  for (const fresh of [false, true]) {
    const url = await direct(ref.code, ref.fileid, fresh);
    if (!url) break;
    up = await fetch(url, { headers }).catch(() => null);
    if (up && (up.ok || up.status === 206)) break;
    linkCache.delete(`${ref.code}:${ref.fileid}`); // link vencido: pede outro uma vez
  }
  if (!up || !(up.ok || up.status === 206)) return text("pedaço indisponível no pCloud", 502);
  const out = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
    const v = up.headers.get(h);
    if (v) out.set(h, v);
  }
  const name = up.headers.get("content-disposition") ?? "";
  if (/\.ts\b/i.test(name) || !out.get("content-type") || out.get("content-type") === "application/octet-stream") out.set("content-type", "video/mp2t");
  if (!out.has("accept-ranges")) out.set("accept-ranges", "bytes");
  // O conteúdo de um arquivo não muda: o navegador pode guardar.
  out.set("cache-control", "private, max-age=86400");
  return new Response(up.body, { status: up.status, headers: out });
}
