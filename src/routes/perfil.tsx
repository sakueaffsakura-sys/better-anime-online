import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { toggleCompleted, toggleFavorite, useLibrary, type Ref } from "@/lib/library";
import { useProfiles } from "@/lib/profiles";
import { PRIVACY } from "@/lib/api";
import { GRID, SavedCard } from "@/components/site/PosterCard";
import { ContinueCard } from "@/components/site/Rows";
import { AccountName } from "@/components/social/AccountName";
import { ProfileBanner } from "@/components/social/BannerPicker";
import { ReferralBox } from "@/components/social/Referral";
import { PrivateEmail } from "@/components/social/PrivateEmail";
import { ProfileAvatar } from "@/components/site/ProfileAvatar";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Minha lista - Better Anime" },
      { name: "description", content: "Seus favoritos e o que você está assistindo." },
      { property: "og:title", content: "Minha lista - Better Anime" },
      { property: "og:description", content: "Seus favoritos e o que você está assistindo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

const ProfileSchema = z
  .object({
    name: z.string().nullish(),
    avatar_url: z.string().nullish(),
    is_admin: z.boolean().nullish(),
    validity: z.string().nullish(),
    created_at: z.string().nullish(),
    banner_url: z.string().nullish(),
  })
  .nullable();
const DELETE_ACCOUNT = "https://sakueaffsakura-sys.github.io/betteranimepainel/excluir-conta.html";
const dateBR = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");

type Tab = "hist" | "fav" | "done";

// Minha lista do perfil em uso (Continuar assistindo, Favoritos, Completos) e, embaixo, os dados da conta.
function ProfilePage() {
  const { session, ready } = useAuth();
  const { current, profiles, openPicker } = useProfiles();
  const navigate = useNavigate();
  const { lib, update } = useLibrary();
  const userId = session?.user.id;
  const [tab, setTab] = useState<Tab>("fav");

  useEffect(() => {
    if (ready && !session) void navigate({ to: "/login" });
  }, [ready, session, navigate]);

  const profile = useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("profiles")
        .select("name,avatar_url,is_admin,validity,created_at,banner_url")
        .eq("id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      const row = ProfileSchema.parse(data);
      return row ? { ...row, vip: !!row.validity && Date.parse(row.validity) > Date.now() } : null;
    },
  });

  if (!session) return <div className="mx-auto my-12 h-64 w-[350px] max-w-full animate-pulse rounded-[4px] bg-[#202024]" />;

  const p = profile.data;
  const name = current?.name || p?.name || session.user.email?.split("@")[0] || "Você";
  const role = p?.is_admin ? "ADMINISTRADOR" : p?.vip ? "VIP" : "USUÁRIO";
  const history = lib.history.filter((h) => !h.hidden);

  const logout = async () => {
    await supabase().auth.signOut();
    toast.success("Você saiu da conta.");
    await navigate({ to: "/" });
  };
  const hide = (path: string) =>
    update((l) => ({ history: l.history.map((h) => (h.ref.path === path ? { ...h, hidden: true } : h)) }));
  const removeFav = (ref: Ref) => update((l) => toggleFavorite(l, ref));
  const removeDone = (ref: Ref) => update((l) => toggleCompleted(l, ref));

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "fav", label: "Favoritos", count: lib.favorites.length },
    { key: "hist", label: "Continuar assistindo", count: history.length },
    { key: "done", label: "Completos", count: lib.completed.length },
  ];

  // Minha lista no visual clássico: cartão central com a foto do perfil em uso, o cargo e a data de
  // entrada da conta; abaixo, abas num painel cinza. Cada perfil tem a sua própria lista.
  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-12 pt-12 xl:px-0">
      <section id="conta" className="mx-auto w-[350px] max-w-full scroll-mt-6 overflow-hidden rounded-[4px] bg-[#202024] text-center">
        <ProfileBanner url={p?.banner_url?.startsWith("https://") ? p.banner_url : ""} />
        <div className="-mt-12 flex flex-col items-center px-5 pb-5">
          <ProfileAvatar url={current?.avatar_url ?? p?.avatar_url ?? ""} size={164} ring={3} ringColor="var(--ba)" />
          <h1 className="mt-4 max-w-full truncate text-2xl font-medium text-white">{name}</h1>
          <p className="mt-0.5 text-[13px] text-white/50">
            {current?.isMain ? "Perfil principal" : "Perfil"}{profiles.length > 1 ? ` • ${profiles.length} perfis nesta conta` : ""}
          </p>
          <button onClick={openPicker} className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-[var(--ba-btn)] px-4 py-2 text-[14.4px] text-white transition-colors hover:bg-[var(--ba-btn-hover)]">
            <Users className="h-4 w-4" /> Trocar ou gerenciar perfis
          </button>
        </div>
        <div className="border-t-2 border-[#131219] px-5 py-[18px] text-[14.4px] leading-[21px] text-[#9a9aa0]">
          <AccountName />
          <p><b className="font-bold text-[#b9b9be]">CARGO:</b> {role}</p>
          {p?.created_at && <p><b className="font-bold text-[#b9b9be]">ENTROU EM:</b> {dateBR(p.created_at)}</p>}
          <p className="flex min-w-0 items-center gap-1"><b className="font-bold text-[#b9b9be]">E-MAIL:</b> <PrivateEmail email={session.user.email ?? ""} /></p>
          <ReferralBox />
        </div>
      </section>

      <div className="mt-[26px]">
        <div role="tablist" aria-label="Minha lista" className="no-scrollbar flex overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`flex h-10 shrink-0 items-center rounded-t-[4px] px-4 text-base ${tab === t.key ? "bg-[#202024] text-white" : "text-white/50 hover:text-white/75"}`}
            >
              {t.label}
              <span className="ml-2.5 rounded-[4px] bg-[#007bff] px-1.5 py-px text-xs font-bold text-white">{t.count}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" className={`rounded-[4px] bg-[#202024] p-4 pb-8 ${tab === "fav" ? "rounded-tl-none" : ""}`}>
          {tab === "hist" &&
            (history.length === 0 ? (
              <Empty text="Nada por aqui ainda. Os episódios que você assistir no site ou no app aparecem aqui." />
            ) : (
              <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
                {history.slice(0, 48).map((h) => <ContinueCard key={h.ref.path} item={h} onRemove={() => hide(h.ref.path)} />)}
              </div>
            ))}
          {tab === "fav" &&
            (lib.favorites.length === 0 ? (
              <Empty text="Toque no coração na página de um anime (ou no ⋮ de um card) para salvá-lo aqui." />
            ) : (
              <div className={GRID}>
                {lib.favorites.map((f) => <SavedCard key={f.path} item={f} meta="Favorito" extra={[{ label: "Remover dos favoritos", onSelect: () => removeFav(f) }]} />)}
              </div>
            ))}
          {tab === "done" &&
            (lib.completed.length === 0 ? (
              <Empty text="Marque como completo os animes que você terminou (no ⋮ de um card ou na página do anime)." />
            ) : (
              <div className={GRID}>
                {lib.completed.map((f) => <SavedCard key={f.path} item={f} meta="Completo" extra={[{ label: "Desmarcar completo", onSelect: () => removeDone(f) }]} />)}
              </div>
            ))}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-[14.4px] text-white/50">
        <button onClick={() => void logout()} className="inline-flex items-center gap-2 hover:text-white">
          <LogOut className="h-4 w-4" /> Sair da conta
        </button>
        <a href={PRIVACY} target="_blank" rel="noreferrer" className="hover:text-white">Política de privacidade</a>
        <a href={DELETE_ACCOUNT} target="_blank" rel="noreferrer" className="hover:text-red-400">Excluir minha conta</a>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-white/50">{text}</p>;
}
