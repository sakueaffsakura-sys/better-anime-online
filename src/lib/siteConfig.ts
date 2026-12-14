import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import iconeBa from "@/assets/icone-ba-claro.png.asset.json";
import { supabase } from "./supabase";

// Aparência do site definida no painel (aba Aparência > Site). Redes sociais e cor das listras são as mesmas do app.
const ConfigSchema = z.object({
  site_logo_url: z.string().nullish().transform((v) => (v && v.startsWith("https://") ? v : "")),
  // "natal" (árvore azul do site), "listras" ou o endereço https de uma imagem enviada no painel.
  site_bg: z.string().nullish().transform((v) => v ?? "natal"),
  site_bg_dim: z.number().nullish().transform((v) => Math.min(85, Math.max(0, v ?? 80))),
  site_color: z.string().nullish().transform((v) => (v === "natal" ? "natal" : "padrao")),
  site_snow: z.boolean().nullish().transform((v) => v ?? false),
  site_snow_amount: z.number().nullish().transform((v) => Math.min(100, Math.max(10, v ?? 40))),
  bg_stripe_color: z.string().nullish().transform((v) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : "#1B3A6B")),
  link_discord: z.string().nullish().transform((v) => v ?? ""),
  link_facebook: z.string().nullish().transform((v) => v ?? ""),
  link_instagram: z.string().nullish().transform((v) => v ?? ""),
  link_twitter: z.string().nullish().transform((v) => v ?? ""),
});

export type SiteConfig = z.infer<typeof ConfigSchema>;

const COLUMNS =
  "site_logo_url,site_bg,site_bg_dim,site_color,site_snow,site_snow_amount,bg_stripe_color,link_discord,link_facebook,link_instagram,link_twitter";

export const siteConfigQuery = () =>
  queryOptions({
    queryKey: ["site-config"],
    queryFn: async () => {
      const { data, error } = await supabase().from("app_config").select(COLUMNS).limit(1).maybeSingle();
      if (error) throw error;
      const parsed = ConfigSchema.safeParse(data ?? {});
      return parsed.success ? parsed.data : null;
    },
    // O painel avisa que muda "em até 10 minutos"; aqui buscamos de novo a cada 5.
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

export function useSiteConfig() {
  return useQuery(siteConfigQuery()).data ?? null;
}

/** Só aceita links https (o painel já exige isso ao salvar). */
export const safeLink = (url: string) => (/^https:\/\/[^\s]+$/.test(url) ? url : "");

// Capa do topo do site: imagem enviada no painel, a árvore de Natal ou o fundo azul listrado do clássico.
export const NATAL_CAPA = "/capa-natal.jpg";
export const ORIGINAL_CAPA = "/img/xfundo2.webp";
export function capaOf(cfg: SiteConfig | null): string {
  const bg = cfg?.site_bg ?? "";
  if (bg.startsWith("https://")) return bg;
  return bg === "natal" ? NATAL_CAPA : ORIGINAL_CAPA;
}

/** Logo do site: o enviado no painel ou o símbolo BA. */
export const SITE_LOGO = iconeBa.url;
export const logoOf = (cfg: SiteConfig | null) => cfg?.site_logo_url || SITE_LOGO;
