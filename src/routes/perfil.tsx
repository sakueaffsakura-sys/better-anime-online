import { tmdb } from "@/lib/utils";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Play, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { toggleFavorite, useLibrary, type Ref } from "@/lib/library";
import { animeQuery, PRIVACY } from "@/lib/api";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil - Better Anime" },
      { name: "description", content: "Seus favoritos e o que você está assistindo." },
      { property: "og:title", content: "Meu perfil - Better Anime" },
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
const idOf = (path: string) => path.replace(/^\/anime\//, "");
const dateBR = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");

// "Minha conta" como no Better Anime clássico: cartão central com foto (borda azul), nome, cargo e data
// de entrada; abaixo, abas (Favoritos com contador) num painel cinza com as capas.
function ProfilePage() {
  const { session, ready } = useAuth();
  const navigate = useNavigate();
  const { lib, update } = useLibrary();
  const userId = session?.user.id;
  const [tab, setTab] = useState<"fav" | "hist">("fav");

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

  if (!session) return <div className="mx-auto my-12 h-64 w-[350px] max-w-full animate-pulse rounded-[4px] bg-[#202024]" />;

  const p = profile.data;
  const name = p?.name || session.user.email?.split("@")[0] || "Você";
  const vip = p?.vip ?? false;
  const role = p?.is_admin ? "ADMINISTRADOR" : vip ? "VIP" : "USUÁRIO";
  const history = lib.history.filter((h) => !h.hidden);

  const logout = async () => {
    await supabase().auth.signOut();
    toast.success("Você saiu da conta.");
    await navigate({ to: "/" });
  };

  const removeFav = (ref: Ref) => update((l) => toggleFavorite(l, ref));
  const hide = (path: string) =>
    update((l) => ({ history: l.history.map((h) => (h.ref.path === path ? { ...h, hidden: true } : h)) }));

  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-12 pt-12 xl:px-0">
      <section className="mx-auto w-[350px] max-w-full overflow-hidden rounded-[4px] bg-[#202024] text-center">
        <div className="flex flex-col items-center px-5 pb-5 pt-6">
          <div className="h-[170px] w-[170px] overflow-hidden rounded-full border-[3px] border-[var(--ba)] bg-[#131219]">
            {p?.avatar_url ? (
              <img src={p.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-6xl font-light text-white/80">{name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <h1 className="mt-4 max-w-full truncate text-2xl font-medium text-white">{name}</h1>
        </div>
        <div className="border-t-2 border-[#131219] px-5 py-[18px] text-[14.4px] leading-[21px] text-[#9a9aa0]">
          <p><b className="font-bold text-[#b9b9be]">CARGO:</b> {role}</p>
          {p?.created_at && <p><b className="font-bold text-[#b9b9be]">ENTROU EM:</b> {dateBR(p.created_at)}</p>}
        </div>
      </section>

      <div className="mt-[26px]">
        <div role="tablist" aria-label="Minha lista" className="flex">
          <TabButton active={tab === "fav"} onClick={() => setTab("fav")} label="Favoritos" count={lib.favorites.length} />
          <TabButton active={tab === "hist"} onClick={() => setTab("hist")} label="Continuar assistindo" count={history.length} />
        </div>
        <div role="tabpanel" className="rounded-[4px] rounded-tl-none bg-[#202024] p-4 pb-10">
          {tab === "fav" ? (
            lib.favorites.length === 0 ? (
              <p className="py-6 text-center text-sm text-white/50">Toque no coração na página de um anime para salvá-lo aqui.</p>
            ) : (
              <div className="grid grid-cols-2 gap-x-[30px] gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {lib.favorites.map((f) => (
                  <FavoriteCard key={f.path} item={f} onRemove={() => removeFav(f)} />
                ))}
              </div>
            )
          ) : history.length === 0 ? (
            <p className="py-6 text-center text-sm text-white/50">Nada por aqui ainda. Os episódios que você assistir no site ou no app aparecem aqui.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {history.slice(0, 24).map((h) => {
                const pct = h.duration > 0 ? Math.min(100, Math.round((h.position / h.duration) * 100)) : 0;
                return (
                  <div key={h.ref.path} className="flex gap-3 rounded-[4px] bg-[#131219] p-2">
                    {h.ref.image && <img src={tmdb(h.ref.image, "w185")} alt="" loading="lazy" decoding="async" className="h-24 w-16 shrink-0 object-cover" />}
                    <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                      <p className="truncate text-sm font-bold">{h.ref.title}</p>
                      <p className="truncate text-xs text-white/50">
                        {h.season > 1 ? `T${h.season} • ` : ""}Episódio {String(h.episode).padStart(2, "0")}{h.language ? ` • ${h.language}` : ""}
                      </p>
                      <div className="h-1 overflow-hidden rounded bg-white/10"><div className="h-full bg-[var(--ba-bar)]" style={{ width: `${pct}%` }} /></div>
                      <div className="mt-1 flex gap-2">
                        {h.episodeId ? (
                          <Link to="/assistir/$animeId/$episodeId" params={{ animeId: idOf(h.ref.path), episodeId: h.episodeId }} className="inline-flex items-center gap-1 rounded-[3px] bg-[var(--ba-btn)] px-2.5 py-1 text-xs text-white hover:bg-[var(--ba-btn-hover)]">
                            <Play className="h-3 w-3 fill-current" /> Continuar
                          </Link>
                        ) : (
                          <Link to="/anime/$id" params={{ id: idOf(h.ref.path) }} className="rounded-[3px] bg-[var(--ba-btn)] px-2.5 py-1 text-xs text-white">Abrir</Link>
                        )}
                        <button onClick={() => hide(h.ref.path)} aria-label="Remover do histórico" className="rounded px-2 text-white/50 hover:text-red-400">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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

function TabButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex h-10 items-center rounded-t-[4px] px-4 text-base ${active ? "bg-[#202024] text-white" : "text-white/50 hover:text-white/75"}`}
    >
      {label}
      <span className="ml-2.5 rounded-[4px] bg-[#007bff] px-1.5 py-px text-xs font-bold text-white">{count}</span>
    </button>
  );
}

// Capa do favorito como no clássico: pôster, "FULL HD" no canto, título em negrito e "Episódios N".
function FavoriteCard({ item, onRemove }: { item: Ref; onRemove: () => void }) {
  const { data } = useQuery(animeQuery(idOf(item.path)));
  const count = data?.episodes.length;
  return (
    <article className="group relative min-w-0">
      <Link to="/anime/$id" params={{ id: idOf(item.path) }} className="block">
        <div className="relative aspect-[160/260] overflow-hidden bg-[#131219]">
          {item.image && <img src={tmdb(item.image, "w342")} alt={item.title} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
          <span className="absolute right-2 top-3 text-base text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">FULL HD</span>
        </div>
        <h3 className="mt-2 line-clamp-2 text-base font-bold leading-[19px] text-white">{item.title}</h3>
        <p className="flex justify-between pt-[3px] text-[14.4px] text-white/40">
          <span>Episódios</span>
          <span>{count ?? ""}</span>
        </p>
      </Link>
      <button
        onClick={onRemove}
        aria-label={`Remover ${item.title} dos favoritos`}
        className="absolute left-1.5 top-1.5 rounded-full bg-black/70 p-1.5 text-white opacity-0 transition-opacity hover:text-red-400 focus:opacity-100 group-hover:opacity-100 max-md:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </article>
  );
}
