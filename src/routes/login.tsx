import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { forgetProfileChoice } from "@/lib/profiles";
import { setRemember, supabase } from "@/lib/supabase";
import { AuthLayout, authButton, authInput, translateAuthError } from "@/components/site/AuthLayout";

export const Route = createFileRoute("/login")({
  // Volta para a TV (login pelo QR Code) ou para o VIP depois de entrar.
  validateSearch: z.object({
    next: z.enum(["tv", "vip"]).optional().catch(undefined),
    c: z.string().max(8).optional().catch(undefined),
  }),
  head: () => ({
    meta: [
      { title: "Login - Better Anime" },
      { name: "description", content: "Entre na sua conta Better Anime." },
      { property: "og:title", content: "Login - Better Anime" },
      { property: "og:description", content: "Entre na sua conta Better Anime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { next, c } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [keep, setKeep] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setRemember(keep);
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      toast.error(translateAuthError(error.message));
      return;
    }
    // Ao entrar, sempre pergunta quem vai assistir.
    const { data } = await supabase().auth.getUser();
    if (data.user) forgetProfileChoice(data.user.id);
    toast.success("Bem-vindo de volta!");
    if (next === "tv") await navigate({ to: "/tv", search: { c } });
    else if (next === "vip") await navigate({ to: "/vip", search: {} });
    else await navigate({ to: "/" });
  };

  const forgot = async () => {
    if (!email.trim()) {
      toast.info("Digite seu e-mail no campo acima e toque de novo em \"Esqueceu sua senha?\".");
      return;
    }
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nova-senha`,
    });
    if (error) toast.error(translateAuthError(error.message));
    else toast.success("Enviamos um link para redefinir a senha no seu e-mail.");
  };

  return (
    <AuthLayout
      title="Fazer Login"
      side={{ title: "Não possui uma conta?", text: "Cadastre-se agora!", to: "/registrar", action: "Cadastrar" }}
    >
      <form onSubmit={(e) => void submit(e)} className="flex w-1/2 flex-col gap-4 max-[800px]:w-3/4">
        <label className="relative block w-full">
          <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
          <input type="email" required autoComplete="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className={`${authInput} pl-9`} />
        </label>
        <label className="relative block w-full">
          <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
          <input type="password" required autoComplete="current-password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className={`${authInput} pl-9`} />
        </label>
        <label className="flex items-center gap-2 text-[15px] font-normal text-white">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-3.5 w-3.5" />
          Lembrar de mim
        </label>
        <button type="button" onClick={() => void forgot()} className="mb-[25px] self-center text-[14.4px] text-white/70 transition-colors duration-[600ms] hover:text-white">
          Esqueceu sua senha?
        </button>
        <button disabled={busy} className={authButton}>{busy ? "Entrando..." : "Login"}</button>
      </form>
    </AuthLayout>
  );
}
