import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Dices, Menu, Search, User, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { listQuery, PLAY_STORE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";

const round = "flex h-10 w-10 items-center justify-center rounded-full bg-card text-foreground transition-colors hover:bg-primary";

export function Header() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const random = async () => {
    try {
      const res = await qc.fetchQuery(listQuery("animes", 1));
      const pick = res.data[Math.floor(Math.random() * res.data.length)];
      if (pick) await navigate({ to: "/anime/$id", params: { id: pick.id } });
    } catch {
      toast.error("Não foi possível sortear um anime agora.");
    }
  };


  const navLink = "text-sm font-medium text-muted-foreground hover:text-foreground";

  return (
    <header className="sticky top-0 z-40 border-b border-border diagonal-texture">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4">
        <button className="md:hidden" aria-label="Abrir menu" onClick={() => setMobileOpen((v) => !v)}>
          {mobileOpen ? <X /> : <Menu />}
        </button>
        <Logo />
        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/" className={navLink} activeProps={{ className: "text-foreground" }} activeOptions={{ exact: true }}>
            Início
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger className={`${navLink} flex items-center gap-1 outline-hidden`}>
              Lista <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem asChild><Link to="/animes">Animes</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/filmes">Filmes</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/todos">Todos</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={navLink}>Aplicativo</a>
          <Link to="/contato" className={navLink}>Contato</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden w-56 lg:block">
            <SearchBox />
          </div>
          <button className={`${round} lg:hidden`} aria-label="Pesquisar" onClick={() => setSearchOpen((v) => !v)}>
            <Search className="h-4 w-4" />
          </button>
          <button className={round} aria-label="Anime aleatório" onClick={() => void random()}>
            <Dices className="h-4 w-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger className={round} aria-label="Conta">
              <User className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {session ? (
                <>
                  <DropdownMenuItem asChild><Link to="/perfil">Perfil</Link></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void supabase().auth.signOut()}>Sair</DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem asChild><Link to="/login">Login</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/registrar">Registrar</Link></DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {searchOpen && (
        <div className="mx-auto max-w-7xl px-4 pb-3 lg:hidden">
          <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      {mobileOpen && (
        <nav className="flex flex-col gap-3 border-t border-border px-4 py-4 md:hidden">
          <Link to="/" className={navLink} onClick={() => setMobileOpen(false)}>Início</Link>
          <Link to="/animes" className={navLink} onClick={() => setMobileOpen(false)}>Animes</Link>
          <Link to="/filmes" className={navLink} onClick={() => setMobileOpen(false)}>Filmes</Link>
          <Link to="/todos" className={navLink} onClick={() => setMobileOpen(false)}>Todos</Link>
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={navLink} onClick={() => setMobileOpen(false)}>Aplicativo</a>
          <Link to="/contato" className={navLink} onClick={() => setMobileOpen(false)}>Contato</Link>
        </nav>
      )}
    </header>
  );
}
