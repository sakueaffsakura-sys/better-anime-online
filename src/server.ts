import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { pcloudPlaylist, pcloudSegment } from "./lib/pcloudProxy";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
// Vídeo dos parceiros que só abre com o Referer do site deles (SushiAnimes). O navegador não deixa
// mandar esse cabeçalho, então o servidor do Better Anime busca o vídeo e repassa em pedaços (Range),
// sem guardar nada e sem abrir o site do parceiro. Só para os servidores de vídeo liberados abaixo.
const STREAM_HOSTS: { host: RegExp; referer: string }[] = [
  { host: /(^|\.)pixel-sus-4k-image\.com$/i, referer: "https://sushianimes.com.br/" },
  { host: /(^|\.)sushianimes\.com\.br$/i, referer: "https://sushianimes.com.br/" },
];

async function streamProxy(request: Request): Promise<Response> {
  const raw = new URL(request.url).searchParams.get("u") ?? "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("bad url", { status: 400 });
  }
  const rule = STREAM_HOSTS.find((r) => r.host.test(target.hostname));
  if (target.protocol !== "https:" || target.port || !rule) return new Response("host not allowed", { status: 403 });
  const headers = new Headers({ Referer: rule.referer, "User-Agent": "Mozilla/5.0" });
  const range = request.headers.get("range");
  if (range) headers.set("Range", range);
  const upstream = await fetch(target.toString(), { headers, redirect: "follow" });
  const out = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges", "last-modified", "etag"]) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  if (!out.has("accept-ranges")) out.set("accept-ranges", "bytes");
  out.set("cache-control", "private, max-age=3600");
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const path = new URL(request.url).pathname;
    // Vídeo M3U8 de pastas do pCloud (playlist e pedaços), pelo servidor do site.
    if ((path === "/api/pcloud/hls" || path === "/api/pcloud/seg") && (request.method === "GET" || request.method === "HEAD")) {
      try {
        return await (path === "/api/pcloud/hls" ? pcloudPlaylist(request) : pcloudSegment(request));
      } catch {
        return new Response("upstream error", { status: 502 });
      }
    }
    if (path === "/api/stream" && (request.method === "GET" || request.method === "HEAD")) {
      try {
        return await streamProxy(request);
      } catch {
        return new Response("upstream error", { status: 502 });
      }
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
