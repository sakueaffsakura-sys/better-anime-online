import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "./supabase";

// Aparência definida no painel (aba Aparência). É a mesma configuração do app.
const ConfigSchema = z.object({
  bg_image_url: z.string().nullish().transform((v) => v ?? ""),
  bg_dim: z.number().nullish().transform((v) => Math.min(85, Math.max(0, v ?? 35))),
  bg_stripe_color: z.string().nullish().transform((v) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : "#1B3A6B")),
  logo_url: z.string().nullish().transform((v) => v ?? ""),
  seasonal_theme: z.string().nullish().transform((v) => v ?? "none"),
  snow_amount: z.number().nullish().transform((v) => Math.min(100, Math.max(10, v ?? 40))),
  link_discord: z.string().nullish().transform((v) => v ?? ""),
  link_facebook: z.string().nullish().transform((v) => v ?? ""),
  link_instagram: z.string().nullish().transform((v) => v ?? ""),
  link_twitter: z.string().nullish().transform((v) => v ?? ""),
});

export type SiteConfig = z.infer<typeof ConfigSchema>;

const COLUMNS = "bg_image_url,bg_dim,bg_stripe_color,logo_url,seasonal_theme,snow_amount,link_discord,link_facebook,link_instagram,link_twitter";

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

// Capa do site: a do painel quando houver; no tema de Natal sem capa no painel, a árvore de Natal do site.
export const NATAL_CAPA = "/capa-natal.jpg";
export function capaOf(cfg: SiteConfig | null): string {
  if (cfg?.bg_image_url) return cfg.bg_image_url;
  return cfg?.seasonal_theme === "natal" ? NATAL_CAPA : "";
}
