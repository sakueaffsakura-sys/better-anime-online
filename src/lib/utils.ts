import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Mesma imagem do TMDB num tamanho próximo do que aparece na tela. A API manda a "original"
 * (às vezes vários MB por capa), o que deixava as páginas lentas. Outras imagens passam sem mudança.
 * w185: miniaturas; w342: capas dos cartões; w500: capa grande; w780: fundos e cartões largos.
 */
export function tmdb(url: string | null | undefined, size: "w185" | "w342" | "w500" | "w780" | "w1280"): string {
  if (!url) return "";
  return url.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/(?:original|w\d{2,4})\//, `https://image.tmdb.org/t/p/${size}/`);
}
