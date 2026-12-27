import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { maskEmail } from "@/lib/privacy";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Heart, LogIn, LogOut, Search, Trophy, Tv, User, UserCog, UserPlus, UserRoundCheck, Users } from "lucide-react";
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

const navLink = "p-2 text-base text-white/50 transition-colors hover:text-white/75";

export function Header() {
  const { session } = useAuth();
  const { current, openPicker } = useProfiles();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Trocar de página fecha o menu do celular.
  useEffect(() => setMobileOpen(false), [pathname]);

  const logout = async () => {
    await supabase().auth.signOut();
    toast.success("Você saiu da conta.");
    await navigate({ to: "/" });
  };

  const random = async () => {
    try {
      const res = await qc.fetchQuery(listQuery("animes", 1));
      const pick = res.data[Math.floor(Math.random() * res.data.length)];
      if (pick) await navigate({ to: "/anime/$id", params: { id: pick.id } });
    } catch {
      toast.error("Não foi possível sortear um anime agora.");
    }
  };

  const close = () => setMobileOpen(false);
  const discord = safeLink(useSiteConfig()?.link_discord ?? "");

  return (
    <header className="relative z-40">
      {/* Celular/tablet (< 992px), como o clássico: botão ☰ com borda e logo na 1ª linha, busca/dado/conta na 2ª;
          o menu abre empurrando o conteúdo para baixo. */}
      <div className="mx-auto flex max-w-[1140px] flex-wrap items-center px-[31px] py-8 lg:h-[146px] lg:flex-nowrap lg:px-4 lg:py-0">
        <button
          className="flex h-10 w-14 items-center justify-center rounded-[4px] border border-white/10 lg:hidden"
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <svg viewBox="0 0 30 30" className="h-[30px] w-[30px]" aria-hidden="true">
            <path stroke="rgba(255,255,255,0.5)" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="2" d="M4 7h22M4 15h22M4 23h22" />
          </svg>
        </button>
        <div className="py-[5px] pr-5 max-lg:ml-auto max-lg:pr-0 lg:p-0">
          <Logo />
        </div>
        <nav className="ml-9 hidden items-center lg:flex" aria-label="Navegação do site">
          <Link to="/" className={navLink} activeProps={{ className: "!text-white" }} activeOptions={{ exact: true }}>
            Home
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger className={`${navLink} flex items-center gap-1 outline-hidden`}>
              Lista <ChevronDown className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="min-w-40 bg-[#1b1c26]">
              <DropdownMenuItem asChild><Link to="/animes">Animes</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/filmes">Filmes</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/lancamentos">Lançamentos</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/todos">Todos</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={navLink}>Aplicativo</a>
          {discord && (
            <a href={discord} target="_blank" rel="noreferrer" className={`${navLink} flex items-center gap-1`}>
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M20 4.5A17 17 0 0 0 15.8 3l-.5 1a15.6 15.6 0 0 0-6.6 0l-.5-1A17 17 0 0 0 4 4.5C1.4 8.4.7 12.2 1 16a17 17 0 0 0 5.2 2.6l1.1-1.8c-.6-.2-1.2-.5-1.8-.9l.4-.3a12.3 12.3 0 0 0 12.2 0l.4.3c-.6.4-1.2.7-1.8.9l1.1 1.8A17 17 0 0 0 23 16c.4-4.4-.7-8.2-3-11.5ZM8.5 13.6c-1 0-1.9-1-1.9-2.2s.8-2.2 1.9-2.2 1.9 1 1.9 2.2-.9 2.2-1.9 2.2Zm7 0c-1 0-1.9-1-1.9-2.2s.8-2.2 1.9-2.2 1.9 1 1.9 2.2-.8 2.2-1.9 2.2Z" /></svg>
              Discord
            </a>
          )}
          <Link to="/salas" className={navLink} activeProps={{ className: "!text-white" }}>Assistir junto</Link>
          <Link to="/contato" className={navLink}>Contato</Link>
        </nav>
        <div className="flex items-center max-lg:basis-full lg:ml-auto">
          {/* Busca como o clássico: bolinha de 40px que abre um campo de 250px no próprio cabeçalho. */}
          <div className={`relative mr-2.5 h-10 transition-all duration-1000 ${searchOpen ? "w-[250px] max-md:w-[180px]" : "w-10"}`}>
            {searchOpen ? (
              <SearchBox autoFocus header onDone={() => setSearchOpen(false)} />
            ) : (
              <button
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(28,27,35,0.6)] text-white"
                aria-label="Pesquisar"
                onClick={() => setSearchOpen(true)}
              >
                <Search className="h-[19px] w-[19px]" strokeWidth={3.2} />
              </button>
            )}
          </div>
          <button className="mr-4 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(28,27,35,0.6)] text-white" aria-label="Anime aleatório" title="Anime Aleatório" onClick={() => void random()}>
            <svg viewBox="0 0 640 512" className="h-[22px] w-[22px] fill-current" aria-hidden="true">
              <path d="M592 192H473.26c12.69 29.59 7.12 65.2-17 89.32L320 417.58V464c0 26.51 21.49 48 48 48h224c26.51 0 48-21.49 48-48V240c0-26.51-21.49-48-48-48zM480 376c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24s24 10.74 24 24c0 13.25-10.75 24-24 24zm-46.37-186.7L258.7 14.37c-19.16-19.16-50.23-19.16-69.39 0L14.37 189.3c-19.16 19.16-19.16 50.23 0 69.39L189.3 433.63c19.16 19.16 50.23 19.16 69.39 0L433.63 258.7c19.16-19.17 19.16-50.24 0-69.4zM96 248c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24s24 10.74 24 24c0 13.25-10.75 24-24 24zm128 128c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24s24 10.74 24 24c0 13.25-10.75 24-24 24zm0-128c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24s24 10.74 24 24c0 13.25-10.75 24-24 24zm0-128c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24s24 10.74 24 24c0 13.25-10.75 24-24 24zm128 128c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24s24 10.74 24 24c0 13.25-10.75 24-24 24z" />
            </svg>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white text-white outline-hidden"
              aria-label={session ? "Perfil e conta" : "Conta"}
            >
              {session && current ? (
                <ProfileAvatar url={current.avatar_url ?? ""} size={38} ring={0} />
              ) : (
                <User className="h-4 w-4 fill-current" />
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52 bg-[#1b1c26]">
              {session ? (
                <>
                  {current && (
                    <>
                      <DropdownMenuLabel className="flex items-center gap-2.5 py-2 font-normal">
                        <ProfileAvatar url={current.avatar_url ?? ""} size={34} ring={0} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-white">{current.name}</span>
                          <span className="block truncate text-xs text-white/50">{maskEmail(session.user.email)}</span>
                        </span>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem asChild><Link to="/perfil"><Heart className="h-4 w-4" /> Minha lista</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/amigos"><UserRoundCheck className="h-4 w-4" /> Amigos</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/salas"><Tv className="h-4 w-4" /> Assistir junto</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/ranking"><Trophy className="h-4 w-4" /> Ranking</Link></DropdownMenuItem>
                  <DropdownMenuItem onClick={openPicker}><Users className="h-4 w-4" /> Trocar perfil</DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/perfil" hash="conta"><UserCog className="h-4 w-4" /> Conta</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => void logout()} className="text-red-300 focus:text-red-200"><LogOut className="h-4 w-4" /> Sair</DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem asChild><Link to="/login"><LogIn className="h-4 w-4" /> Login</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/registrar"><UserPlus className="h-4 w-4" /> Registrar</Link></DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {mobileOpen && <MobileMenu discord={discord} onClose={close} />}
      </div>
    </header>
  );
}

// Menu do celular como o do clássico: lista à esquerda, links 40px (padding 8px 0), "Lista" abre os subitens.
function MobileMenu({ discord, onClose }: { discord: string; onClose: () => void }) {
  const [listOpen, setListOpen] = useState(false);
  const item = "block py-2 text-base text-white/50 hover:text-white/75";
  const sub = "block px-6 py-1 text-base text-white hover:bg-white/5";
  return (
    <nav className="mt-4 basis-full rounded-[4px] border border-white/10 bg-[#16151c]/95 px-4 py-2 lg:hidden" aria-label="Menu">
      <Link to="/" className={item} activeProps={{ className: "!text-white" }} activeOptions={{ exact: true }} onClick={onClose}>Home</Link>
      <button type="button" className={`${item} flex items-center gap-1`} aria-expanded={listOpen} onClick={() => setListOpen((v) => !v)}>
        Lista <ChevronDown className={`h-3.5 w-3.5 transition-transform ${listOpen ? "rotate-180" : ""}`} />
      </button>
      {listOpen && (
        <div className="mb-2 rounded-[4px] bg-[#1b1c26] py-2">
          <Link to="/animes" className={sub} onClick={onClose}>Animes</Link>
          <Link to="/filmes" className={sub} onClick={onClose}>Filmes</Link>
          <Link to="/lancamentos" className={sub} onClick={onClose}>Lançamentos</Link>
          <Link to="/todos" className={sub} onClick={onClose}>Todos</Link>
        </div>
      )}
      <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={item} onClick={onClose}>Aplicativo</a>
      {discord && <a href={discord} target="_blank" rel="noreferrer" className={item} onClick={onClose}>Discord</a>}
      <Link to="/salas" className={item} onClick={onClose}>Assistir junto</Link>
      <Link to="/amigos" className={item} onClick={onClose}>Amigos</Link>
      <Link to="/ranking" className={item} onClick={onClose}>Ranking</Link>
      <Link to="/ajuda" className={item} onClick={onClose}>Ajuda</Link>
      <Link to="/contato" className={item} onClick={onClose}>Contato</Link>
    </nav>
  );
}
