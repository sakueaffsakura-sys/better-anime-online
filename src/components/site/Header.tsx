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

const navLink = "text-[15px] text-white/60 transition-colors hover:text-white";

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

  const close = () => setMobileOpen(false);

  return (
    <header className="relative z-40 diagonal-texture">
      <div className="mx-auto flex h-[148px] max-w-[1140px] items-center gap-10 px-4 max-md:h-20 max-md:gap-4">
        <button className="md:hidden" aria-label="Abrir menu" onClick={() => setMobileOpen((v) => !v)}>
          {mobileOpen ? <X /> : <Menu />}
        </button>
        <Logo />
        <nav className="hidden items-center gap-4 md:flex" aria-label="Navegação do site">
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
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/todos">Todos</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={navLink}>Aplicativo</a>
          <Link to="/contato" className={navLink}>Contato</Link>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <button
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#191a22] text-white hover:bg-primary"
            aria-label="Pesquisar"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          <button className="text-white hover:text-primary" aria-label="Anime aleatório" title="Anime Aleatório" onClick={() => void random()}>
            <Dices className="h-6 w-6" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-white outline-hidden hover:bg-white/10"
              aria-label="Conta"
            >
              <User className="h-4 w-4 fill-current" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40 bg-[#1b1c26]">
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
        <div className="mx-auto -mt-8 max-w-[1140px] px-4 pb-4 max-md:mt-0">
          <div className="ml-auto max-w-md">
            <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        </div>
      )}
      {mobileOpen && (
        <nav className="flex flex-col gap-3 border-t border-border px-4 py-4 md:hidden" aria-label="Menu">
          <Link to="/" className={navLink} onClick={close}>Home</Link>
          <Link to="/animes" className={navLink} onClick={close}>Animes</Link>
          <Link to="/filmes" className={navLink} onClick={close}>Filmes</Link>
          <Link to="/todos" className={navLink} onClick={close}>Todos</Link>
          <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={navLink} onClick={close}>Aplicativo</a>
          <Link to="/contato" className={navLink} onClick={close}>Contato</Link>
        </nav>
      )}
    </header>
  );
}
