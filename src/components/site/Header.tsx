import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Dices, Heart, LogIn, LogOut, Menu, Search, Smartphone, UserCog, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { listQuery, PLAY_STORE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useProfiles } from "@/lib/profiles";
import { safeLink, useSiteConfig } from "@/lib/siteConfig";
import { supabase } from "@/lib/supabase";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";
import { ProfileAvatar } from "./ProfileAvatar";

const NAV = [
  { to: "/", label: "Início", exact: true },
  { to: "/animes", label: "Animes", exact: false },
  { to: "/filmes", label: "Filmes", exact: false },
  { to: "/lancamentos", label: "Lançamentos", exact: false },
] as const;

const navLink = "rounded-full px-3 py-1.5 text-[14.5px] font-medium text-white/70 transition-colors hover:text-white";
const roundBtn = "flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white";

// Cabeçalho fixo: transparente em cima do destaque e escuro com desfoque ao rolar a página.
export function Header() {
  const { session } = useAuth();
  const { current, openPicker } = useProfiles();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [solid, setSolid] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const discord = safeLink(useSiteConfig()?.link_discord ?? "");

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setMobileOpen(false), [pathname]);

  const random = async () => {
    try {
      const res = await qc.fetchQuery(listQuery("animes", 1));
      const pick = res.data[Math.floor(Math.random() * res.data.length)];
      if (pick) await navigate({ to: "/anime/$id", params: { id: pick.id } });
    } catch {
      toast.error("Não foi possível sortear um anime agora.");
    }
  };

  const logout = async () => {
    await supabase().auth.signOut();
    toast.success("Você saiu da conta.");
    await navigate({ to: "/" });
  };

  const opaque = solid || mobileOpen || pathname !== "/";
  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 ${opaque ? "border-b border-white/5 bg-[var(--page)]/90 backdrop-blur-xl" : "bg-linear-to-b from-black/70 to-transparent"}`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-2 px-4 sm:px-6 xl:px-8">
        <button className={`${roundBtn} lg:hidden`} aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((v) => !v)}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Navegação do site">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={navLink} activeProps={{ className: "!text-white bg-white/10" }} activeOptions={{ exact: n.exact }}>
              {n.label}
            </Link>
          ))}
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={navLink}>Aplicativo</a>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <div className={`transition-all duration-300 ${searchOpen ? "w-[220px] sm:w-[280px]" : "w-10"}`}>
            {searchOpen ? (
              <SearchBox autoFocus header onDone={() => setSearchOpen(false)} />
            ) : (
              <button className={roundBtn} aria-label="Pesquisar" onClick={() => setSearchOpen(true)}>
                <Search className="h-5 w-5" />
              </button>
            )}
          </div>
          <button className={`${roundBtn} max-sm:hidden`} aria-label="Anime aleatório" title="Anime aleatório" onClick={() => void random()}>
            <Dices className="h-5 w-5" />
          </button>
          {session ? (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Perfil e conta" className="ml-1 rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--ba)]">
                <ProfileAvatar url={current?.avatar_url ?? ""} size={36} ring={1} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56 border-[var(--line)] bg-[var(--surface-2)] text-white">
                <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
                  <ProfileAvatar url={current?.avatar_url ?? ""} size={34} ring={0} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{current?.name || "Perfil"}</span>
                    <span className="block truncate text-xs font-normal text-[var(--dim)]">{session.user.email}</span>
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[var(--line)]" />
                <DropdownMenuItem asChild><Link to="/perfil"><Heart className="h-4 w-4" /> Minha lista</Link></DropdownMenuItem>
                <DropdownMenuItem onSelect={openPicker}><Users className="h-4 w-4" /> Trocar perfil</DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/perfil" hash="conta"><UserCog className="h-4 w-4" /> Conta</Link></DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[var(--line)]" />
                <DropdownMenuItem onSelect={() => void logout()} className="text-red-300 focus:text-red-200"><LogOut className="h-4 w-4" /> Sair da conta</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/login" className="ml-1 inline-flex h-9 items-center gap-2 rounded-full bg-[var(--ba)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--ba-hover)]">
              <LogIn className="h-4 w-4" /> Entrar
            </Link>
          )}
        </div>
      </div>
      {mobileOpen && (
        <nav className="border-t border-white/5 bg-[var(--page)] px-4 pb-4 pt-2 lg:hidden" aria-label="Menu">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="block rounded-lg px-3 py-2.5 text-base text-white/80 hover:bg-white/5" activeProps={{ className: "!text-white bg-white/10" }} activeOptions={{ exact: n.exact }}>
              {n.label}
            </Link>
          ))}
          <Link to="/todos" className="block rounded-lg px-3 py-2.5 text-base text-white/80 hover:bg-white/5">Todos</Link>
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-base text-white/80 hover:bg-white/5"><Smartphone className="h-4 w-4" /> Aplicativo</a>
          {discord && <a href={discord} target="_blank" rel="noreferrer" className="block rounded-lg px-3 py-2.5 text-base text-white/80 hover:bg-white/5">Discord</a>}
          <button type="button" onClick={() => void random()} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-base text-white/80 hover:bg-white/5"><Dices className="h-4 w-4" /> Anime aleatório</button>
          <Link to="/contato" className="block rounded-lg px-3 py-2.5 text-base text-white/80 hover:bg-white/5">Contato</Link>
        </nav>
      )}
    </header>
  );
}
