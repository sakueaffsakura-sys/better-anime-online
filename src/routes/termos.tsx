import { createFileRoute, Link } from "@tanstack/react-router";
import { PRIVACY } from "@/lib/api";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso - Better Anime" },
      { name: "description", content: "Termos de uso do Better Anime." },
      { property: "og:title", content: "Termos de Uso - Better Anime" },
      { property: "og:description", content: "Termos de uso do Better Anime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 text-sm leading-relaxed text-white/85">
      <h1 className="mb-6 text-3xl font-normal text-white">Termos de Uso</h1>
      <p className="mb-4">Ao usar o Better Anime você concorda com estes termos.</p>
      <h2 className="mb-2 mt-6 text-lg font-medium text-white">Conta</h2>
      <p className="mb-4">Você é responsável pelo uso da sua conta e por manter sua senha em segredo. A mesma conta funciona no site e no app.</p>
      <h2 className="mb-2 mt-6 text-lg font-medium text-white">Comentários</h2>
      <p className="mb-4">Não publique conteúdo ofensivo, ilegal, spam ou dados pessoais de outras pessoas. Comentários que violem estas regras podem ser removidos e a conta suspensa.</p>
      <h2 className="mb-2 mt-6 text-lg font-medium text-white">Conteúdo</h2>
      <p className="mb-4">
        O Better Anime organiza informações e links de um catálogo de terceiros. Se você é titular de direitos e quer a remoção de um título,
        fale conosco pela página de <Link to="/contato" className="text-primary">Contato</Link>.
      </p>
      <h2 className="mb-2 mt-6 text-lg font-medium text-white">Privacidade</h2>
      <p className="mb-4">
        Veja como tratamos seus dados na <a href={PRIVACY} target="_blank" rel="noreferrer" className="text-primary">Política de Privacidade</a>.
      </p>
    </div>
  );
}
