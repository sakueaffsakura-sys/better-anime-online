import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Play, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { toggleFavorite, useLibrary, type Ref } from "@/lib/library";
import { PRIVACY } from "@/lib/api";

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

const ProfileSchema = z.object({ name: z.string().nullish(), avatar_url: z.string().nullish() }).nullable();
const DELETE_ACCOUNT = "https://sakueaffsakura-sys.github.io/betteranimepainel/excluir-conta.html";
const idOf = (path: string) => path.replace(/^\/anime\//, "");

function ProfilePage() {
  const { session, ready } = useAuth();
  const navigate = useNavigate();
  const { lib, update } = useLibrary();
  const userId = session?.user.id;

  useEffect(() => {
    if (ready && !session) void navigate({ to: "/login" });
  }, [ready, session, navigate]);

  const profile = useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase().from("profiles").select("name,avatar_url").eq("id", userId ?? "").maybeSingle();
      if (error) throw error;
      return ProfileSchema.parse(data);
    },
  });

  if (!session) return <div className="mx-auto my-10 h-64 max-w-5xl animate-pulse rounded-md bg-card" />;

  const name = profile.data?.name || session.user.email?.split("@")[0] || "Você";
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
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-center gap-4 rounded-md bg-card p-5">
        {profile.data?.avatar_url ? (
          <img src={profile.data.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold">{name.slice(0, 1).toUpperCase()}</div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{name}</h1>
          <p className="truncate text-sm text-muted-foreground">{session.user.email}</p>
        </div>
        <button onClick={() => void logout()} className="inline-flex items-center gap-2 rounded-md bg-background px-4 py-2 text-sm hover:bg-accent">
          <LogOut className="h-4 w-4" /> Sair
        </button>
      </div>

      <h2 className="mb-4 mt-10 text-xl font-bold">Continuar assistindo</h2>
      {history.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nada por aqui ainda. Os episódios que você assistir no site ou no app aparecem aqui.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {history.slice(0, 24).map((h) => {
            const pct = h.duration > 0 ? Math.min(100, Math.round((h.position / h.duration) * 100)) : 0;
            return (
              <div key={h.ref.path} className="flex gap-3 rounded-md bg-card p-2">
                {h.ref.image && <img src={h.ref.image} alt="" loading="lazy" className="h-24 w-16 shrink-0 rounded object-cover" />}
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                  <p className="truncate text-sm font-semibold">{h.ref.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {h.season > 1 ? `T${h.season} • ` : ""}Episódio {h.episode}{h.language ? ` • ${h.language}` : ""}
                  </p>
                  <div className="h-1 overflow-hidden rounded bg-background"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
                  <div className="mt-1 flex gap-2">
                    {h.episodeId ? (
                      <Link to="/assistir/$animeId/$episodeId" params={{ animeId: idOf(h.ref.path), episodeId: h.episodeId }} className="inline-flex items-center gap-1 rounded bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                        <Play className="h-3 w-3" /> Continuar
                      </Link>
                    ) : (
                      <Link to="/anime/$id" params={{ id: idOf(h.ref.path) }} className="rounded bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">Abrir</Link>
                    )}
                    <button onClick={() => hide(h.ref.path)} aria-label="Remover do histórico" className="rounded px-2 text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h2 className="mb-4 mt-10 text-xl font-bold">Favoritos</h2>
      {lib.favorites.length === 0 ? (
        <p className="text-sm text-muted-foreground">Toque no coração na página de um anime para salvá-lo aqui.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {lib.favorites.map((f) => (
            <div key={f.path} className="group relative">
              <Link to="/anime/$id" params={{ id: idOf(f.path) }} className="block">
                <div className="aspect-[2/3] overflow-hidden rounded-md bg-card">
                  {f.image && <img src={f.image} alt={f.title} loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <p className="mt-2 line-clamp-2 text-sm font-medium group-hover:text-primary">{f.title}</p>
              </Link>
              <button onClick={() => removeFav(f)} aria-label="Remover dos favoritos" className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1.5 text-white hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-12 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <a href={PRIVACY} target="_blank" rel="noreferrer" className="hover:text-foreground">Política de privacidade</a>
        <a href={DELETE_ACCOUNT} target="_blank" rel="noreferrer" className="hover:text-destructive">Excluir minha conta</a>
      </div>
    </div>
  );
}
