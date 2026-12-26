import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";


export const Route = createFileRoute("/vip")({
  validateSearch: z.object({ status: z.enum(["ok", "pendente", "erro"]).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "Seja VIP - Better Anime" },
      { name: "description", content: "Planos VIP do Better Anime: assista sem anúncios e ganhe o selo VIP no perfil." },
      { property: "og:title", content: "Seja VIP - Better Anime" },
    ],
  }),
  component: VipPage,
});

const Benefit = z.object({ t: z.string(), ok: z.boolean().optional() });
const Plan = z.object({
  id: z.string(),
  period: z.string().optional(),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable().optional(),
  badge: z.string().optional(),
  note: z.string().optional(),
  button: z.string().optional(),
  active: z.boolean().optional(),
  benefits: z.array(Benefit).optional(),
});
const Config = z.object({
  vip_plans: z.array(Plan).catch([]),
  vip_bg_url: z.string().catch(""),
  vip_title: z.string().catch(""),
  vip_subtitle: z.string().catch(""),
  vip_accent: z.string().catch("#3d7bff"),
  vip_terms: z.string().catch(""),
  pay_mode: z.string().catch("link"),
  vip_buy_link: z.string().nullable().catch(""),
});
type PlanT = z.infer<typeof Plan>;
const CheckoutResult = z.object({ url: z.string().optional(), error: z.string().optional() });

const money = (v: number) =>
  "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,00$/, "");
const noteOf = (p: PlanT) => (p.note || (p.period === "ano" ? "/ano" : "/mês")).trim();
const isVideo = (u: string) => /\.(mp4|webm)(\?|$)/i.test(u);

const STATUS = {
  ok: ["Pagamento aprovado! 👑", "Seu VIP já está ativo. Volte ao app e aproveite sem anúncios.", "#16351f"],
  pendente: ["Pagamento em análise", "Assim que o Mercado Pago aprovar, o VIP entra sozinho e você recebe um aviso.", "#3a2f12"],
  erro: ["O pagamento não foi concluído", "Nada foi cobrado. Você pode tentar de novo quando quiser.", "#3a1a1a"],
} as const;

function VipPage() {
  const { status } = Route.useSearch();
  const { session } = useAuth();
  const [annual, setAnnual] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const { data: cfg } = useQuery({
    queryKey: ["vip-config"],
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("app_config")
        .select("vip_plans,vip_bg_url,vip_title,vip_subtitle,vip_accent,vip_terms,pay_mode,vip_buy_link")
        .eq("id", 1)
        .single();
      if (error) throw error;
      return Config.parse(data);
    },
    staleTime: 60_000,
  });
  const rawAccent = cfg?.vip_accent ?? "";
  const accent = /^#[0-9a-f]{6}$/i.test(rawAccent) ? rawAccent : "#3d7bff";
  const plans = (cfg?.vip_plans ?? []).filter((p) => p.active !== false && p.price > 0);
  const hasBoth = plans.some((p) => p.period === "ano") && plans.some((p) => p.period !== "ano");
  const shown = hasBoth ? plans.filter((p) => (p.period === "ano") === annual) : plans;
  const cheapest = plans.length ? Math.min(...plans.map((p) => (p.period === "ano" ? p.price / 12 : p.price))) : null;
  const bg = cfg?.vip_bg_url?.startsWith("https://") ? cfg.vip_bg_url : "";

  const buy = async (p: PlanT): Promise<void> => {
    if (!cfg) return;
    if (cfg.pay_mode === "off") {
      toast("Assinaturas pausadas no momento.");
      return;
    }
    if (cfg.pay_mode === "link") {
      const link = cfg.vip_buy_link ?? "";
      if (link.startsWith("https://")) window.location.href = link + (link.includes("?") ? "&" : "?") + "plano=" + encodeURIComponent(p.id);
      else toast("Assinatura chega em breve.");
      return;
    }
    setBusy(p.id);
    const { data, error } = await supabase().functions.invoke("mp-checkout", { body: { plan_id: p.id } });
    setBusy(null);
    const res = CheckoutResult.safeParse(data);
    const url = res.success ? res.data.url : undefined;
    if (error || !url?.startsWith("https://")) {
      toast((res.success && res.data.error) || "Não foi possível abrir o pagamento. Tente de novo.");
      return;
    }
    window.location.href = url;
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="relative h-[360px] overflow-hidden md:h-[440px]">
        {bg && isVideo(bg) && <video src={bg} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />}
        {bg && !isVideo(bg) && <img src={bg} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {!bg && <div className="absolute inset-0 bg-gradient-to-b from-[#1b2450] to-black" />}
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/55 to-black" />
      </div>
      <div className="relative mx-auto -mt-24 max-w-3xl px-3 pb-16">
        {status && (
          <div className="mb-4 rounded-2xl border border-white/10 p-4" style={{ background: STATUS[status][2] }}>
            <p className="text-lg font-bold">{STATUS[status][0]}</p>
            <p className="text-sm text-white/80">{STATUS[status][1]}</p>
          </div>
        )}
        <div className="rounded-3xl bg-[#17171c] px-4 py-7 text-center md:px-8">
          <h1 className="text-3xl font-extrabold leading-tight md:text-4xl" style={{ color: accent }}>
            {cfg?.vip_title || "Deixe-se levar pelo anime"}
          </h1>
          {cheapest !== null && (
            <p className="mt-1 text-2xl font-extrabold md:text-3xl">A partir de {money(cheapest)}/mês</p>
          )}
          {cfg?.vip_subtitle && <p className="mx-auto mt-3 max-w-xl text-white/85">{cfg.vip_subtitle}</p>}
          {hasBoth && (
            <div className="mx-auto mt-6 flex max-w-sm rounded-full bg-[#2a2a30] p-1">
              {[false, true].map((yr) => (
                <button
                  key={String(yr)}
                  type="button"
                  onClick={() => setAnnual(yr)}
                  className={`flex-1 rounded-full py-2.5 text-sm font-bold ${annual === yr ? "bg-white text-black" : "text-white/70"}`}
                >
                  {yr ? "Anual" : "Mensal"}
                  {plans.some((p) => (p.period === "ano") === yr && (p.old_price ?? 0) > 0) && (
                    <span className="block text-[10px] font-semibold">Oferta disponível</span>
                  )}
                </button>
              ))}
            </div>
          )}
          <div className="mt-6 grid gap-4 text-left md:grid-cols-2">
            {shown.map((p) => (
              <div key={p.id} className="rounded-2xl bg-[#0b0b0f] p-5">
                <div className="flex items-center gap-2">
                  <h2 className="flex-1 text-2xl font-extrabold">{p.name}</h2>
                  {p.badge && (
                    <span className="rounded-full bg-[#f1e6cf] px-3 py-1.5 text-[11px] font-bold text-[#2b2418]">
                      {p.badge.toUpperCase()} ✦
                    </span>
                  )}
                </div>
                <p className="mt-3 text-lg font-extrabold">
                  {p.old_price != null && p.old_price > 0 && <s className="mr-1.5 text-white/45">{money(p.old_price)}</s>}
                  {money(p.price)} <span className="font-bold">{noteOf(p)}</span>
                </p>
                <ul className="mt-3 space-y-2">
                  {(p.benefits ?? []).filter((b) => b.t).map((b) => (
                    <li key={b.t} className={`flex gap-2.5 text-sm ${b.ok === false ? "text-white/55" : ""}`}>
                      {b.ok === false ? (
                        <X className="mt-0.5 size-4 shrink-0 text-white/45" />
                      ) : (
                        <Check className="mt-0.5 size-4 shrink-0" style={{ color: accent }} />
                      )}
                      {b.t}
                    </li>
                  ))}
                </ul>
                {session ? (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void buy(p)}
                    className="mt-5 w-full rounded-full py-3.5 font-bold disabled:opacity-50"
                    style={{ background: accent }}
                  >
                    {busy === p.id ? "Abrindo pagamento…" : p.button || "Assinar agora"}
                  </button>
                ) : (
                  <Link to="/login" className="mt-5 block w-full rounded-full py-3.5 text-center font-bold" style={{ background: accent }}>
                    Aproveite esta oferta
                  </Link>
                )}
              </div>
            ))}
          </div>
          {cfg?.vip_terms && <p className="mt-6 text-xs leading-relaxed text-white/55">{cfg.vip_terms}</p>}
          {!session && (
            <Link to="/login" className="mt-4 inline-block p-2 text-sm font-bold" style={{ color: accent }}>
              Já tem conta? Entrar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
