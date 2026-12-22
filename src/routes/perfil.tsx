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
  const [tab, setTab] = useState<Tab>("hist");

  useEffect(() => {
    if (ready && !session) void navigate({ to: "/login" });
  }, [ready, session, navigate]);

  const profile = useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("profiles")
        .select("name,avatar_url,is_admin,validity,created_at")
        .eq("id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      const row = ProfileSchema.parse(data);
      return row ? { ...row, vip: !!row.validity && Date.parse(row.validity) > Date.now() } : null;
    },
  });

  if (!session) return <div className="mx-auto my-12 h-64 max-w-[1280px] animate-pulse rounded-2xl bg-white/[0.03]" />;

  const p = profile.data;
  const name = current?.name || p?.name || session.user.email?.split("@")[0] || "Você";
  const role = p?.is_admin ? "Administrador" : p?.vip ? "VIP" : "Usuário";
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
    { key: "hist", label: "Continuar assistindo", count: history.length },
    { key: "fav", label: "Favoritos", count: lib.favorites.length },
    { key: "done", label: "Completos", count: lib.completed.length },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-12 pt-8 sm:px-6 xl:px-8">
      <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <ProfileAvatar url={current?.avatar_url ?? p?.avatar_url ?? ""} size={88} ring={3} ringColor="var(--ba)" />
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[var(--ba-text)]">Perfil{current?.isMain ? " principal" : ""}</p>
          <h1 className="truncate text-[26px] font-extrabold tracking-tight">{name}</h1>
          <p className="text-[13.5px] text-[var(--dim)]">{profiles.length > 1 ? `${profiles.length} perfis nesta conta • ` : ""}Cada perfil tem a sua lista</p>
        </div>
        <button onClick={openPicker} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-[14.5px] font-semibold ring-1 ring-white/15 hover:bg-white/20">
          <Users className="h-4 w-4" /> Trocar ou gerenciar perfis
        </button>
      </section>

      <div role="tablist" aria-label="Minha lista" className="no-scrollbar mt-8 flex gap-2 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[14.5px] font-medium transition ${tab === t.key ? "bg-[var(--ba)] text-white" : "bg-[var(--surface-2)] text-white/75 hover:text-white"}`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 text-[12px] ${tab === t.key ? "bg-white/25" : "bg-white/10"}`}>{t.count}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-6">
        {tab === "hist" &&
          (history.length === 0 ? (
            <Empty text="Nada por aqui ainda. Os episódios que você assistir no site ou no app aparecem aqui." />
          ) : (
            <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

      <section id="conta" className="mt-14 scroll-mt-24 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <h2 className="text-[19px] font-bold">Conta</h2>
        <dl className="mt-4 grid gap-3 text-[14.5px] sm:grid-cols-3">
          <div><dt className="text-[var(--dim)]">E-mail</dt><dd className="truncate">{session.user.email}</dd></div>
          <div><dt className="text-[var(--dim)]">Cargo</dt><dd>{role}</dd></div>
          {p?.created_at && <div><dt className="text-[var(--dim)]">Entrou em</dt><dd>{dateBR(p.created_at)}</dd></div>}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14.5px]">
          <button onClick={() => void logout()} className="inline-flex items-center gap-2 text-white/80 hover:text-white">
            <LogOut className="h-4 w-4" /> Sair da conta
          </button>
          <a href={PRIVACY} target="_blank" rel="noreferrer" className="text-white/60 hover:text-white">Política de privacidade</a>
          <a href={DELETE_ACCOUNT} target="_blank" rel="noreferrer" className="text-white/60 hover:text-red-300">Excluir minha conta</a>
        </div>
      </section>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-[var(--line)] px-6 py-12 text-center text-[14.5px] text-white/55">{text}</p>;
}
