import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { GooglePlayBadge } from "@/components/site/Footer";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/ajuda")({
  head: () => ({
    meta: [
      { title: "Ajuda e sugestões - Better Anime" },
      { name: "description", content: "Perguntas frequentes do Better Anime e espaço para mandar sugestões." },
      { property: "og:title", content: "Ajuda - Better Anime" },
      { property: "og:description", content: "Perguntas frequentes e sugestões." },
    ],
  }),
  component: HelpPage,
});

const FAQ: [string, string][] = [
  ["O Better Anime é grátis?", "Sim. Você assiste de graça com anúncios. Quem é VIP assiste sem anúncios e ganha o selo 👑 no perfil."],
  ["Como viro VIP?", "No app, abra o menu e toque em \"Seja VIP\". Lá aparecem os planos, o teste grátis (para quem nunca foi VIP) e o campo para código VIP de sorteio."],
  ["O vídeo não carrega. O que faço?", "Toque em \"Tentar novamente\" ou troque o idioma (Dublado/Legendado). Se continuar, use o botão de bandeira no player para reportar: a equipe recebe o aviso."],
  ["Como assisto junto com amigos?", "Abra um episódio e toque em \"Assistir junto\". Crie a sala e chame seus amigos: o vídeo fica sincronizado e tem chat escrito e de voz."],
  ["Como viramos amigos?", "Vocês precisam se seguir. Mande seu link de convite (Conta → Editar → Convidar amigos) e, quem entrar por ele, já segue você."],
  ["Posso ter mais de um perfil na conta?", "Sim. Cada perfil tem a própria lista, histórico e foto. Dá para colocar senha no perfil."],
  ["O que é o código de parceiro?", "É o código de quem te indicou o Better Anime (influenciadores e páginas parceiras). Use em Conta → Código de parceiro."],
  ["Como apago minha conta?", "No app, em Conta, no fim da tela, tem a opção de excluir a conta e os dados."],
];

function HelpPage() {
  const { session } = useAuth();
  const [open, setOpen] = useState<number | null>(0);
  const [kind, setKind] = useState<"ideia" | "anime" | "problema">("ideia");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!session) return;
    setBusy(true);
    const { error } = await supabase().from("suggestions").insert({ user_id: session.user.id, kind, body: body.trim().slice(0, 600) });
    setBusy(false);
    if (error) return void toast.error(error.message.includes("5 sugestões") ? error.message : "Não foi possível enviar agora.");
    setBody("");
    toast.success("Obrigado! A equipe vai ler.");
  };
  return (
    <div className="mx-auto max-w-[760px] px-4 pb-16 pt-10">
      <h1 className="text-3xl font-bold">Ajuda</h1>
      <p className="mt-1 text-white/55">Perguntas frequentes e espaço para mandar ideias.</p>
      <div className="mt-6 space-y-2">
        {FAQ.map(([q, a], i) => (
          <div key={q} className="overflow-hidden rounded-xl bg-white/[0.04] ring-1 ring-white/10">
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left font-semibold">
              {q} <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <p className="px-4 pb-4 text-[15px] leading-relaxed text-white/70">{a}</p>}
          </div>
        ))}
      </div>

      <h2 id="sugestao" className="mt-10 scroll-mt-6 text-2xl font-bold">O que você quer no Better Anime?</h2>
      <p className="mt-1 text-white/55">Mande uma ideia, peça um anime ou conte um problema.</p>
      {!session ? (
        <p className="mt-4 rounded-xl bg-white/[0.04] p-4 text-sm text-white/60">
          <Link to="/login" className="font-semibold text-[var(--ba)]">Entre na sua conta</Link> para mandar sugestões.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {([["ideia", "💡 Ideia"], ["anime", "🎬 Pedir anime"], ["problema", "🐞 Problema"]] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setKind(k)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ${kind === k ? "bg-[var(--ba)] ring-[var(--ba)]" : "bg-white/5 ring-white/10 hover:bg-white/10"}`}>{l}</button>
            ))}
          </div>
          <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, 600))} rows={4}
            placeholder={kind === "anime" ? "Qual anime você quer ver aqui?" : kind === "problema" ? "O que aconteceu?" : "Conte sua ideia"}
            className="w-full rounded-xl bg-[#131219] p-3 outline-none ring-1 ring-white/10 focus:ring-[var(--ba)]" />
          <button type="button" disabled={busy || body.trim().length < 3} onClick={() => void send()}
            className="rounded-full bg-[var(--ba)] px-6 py-2.5 font-semibold hover:bg-[var(--ba-hover)] disabled:opacity-50">
            {busy ? "Enviando…" : "Enviar"}
          </button>
        </div>
      )}

      <div className="mt-12 rounded-2xl bg-gradient-to-br from-[var(--ba)]/25 to-transparent p-6 text-center ring-1 ring-white/10">
        <h2 className="text-xl font-bold">Baixe o app</h2>
        <p className="mb-4 mt-1 text-white/60">Perfis, salas para assistir junto, avisos de episódio novo e downloads.</p>
        <GooglePlayBadge />
      </div>
    </div>
  );
}
