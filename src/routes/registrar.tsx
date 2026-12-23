import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Mail, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { checkName, useNameCheck } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { PRIVACY } from "@/lib/api";
import { AuthLayout, authButton, authInput, translateAuthError } from "@/components/site/AuthLayout";

export const Route = createFileRoute("/registrar")({
  head: () => ({
    meta: [
      { title: "Cadastrar - Better Anime" },
      { name: "description", content: "Crie sua conta Better Anime." },
      { property: "og:title", content: "Cadastrar - Better Anime" },
      { property: "og:description", content: "Crie sua conta Better Anime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const nameCheck = useNameCheck(name);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Nome único: confere antes de criar a conta (o banco também confere).
    const taken = await checkName(name).catch(() => "");
    if (taken) { toast.error(taken); return; }
    if (password.length < 6) { toast.error("A senha precisa ter pelo menos 6 caracteres."); return; }
    if (password !== confirm) { toast.error("As senhas não conferem."); return; }
    setBusy(true);
    const { data, error } = await supabase().auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/perfil` },
    });
    setBusy(false);
    if (error) {
      toast.error(translateAuthError(error.message));
      return;
    }
    // Sem verificação de e-mail: a conta já nasce confirmada; se o cadastro não abriu sessão, entra direto.
    const signed = data.session ? { error: null } : await supabase().auth.signInWithPassword({ email: email.trim(), password });
    if (signed.error) {
      toast.success("Conta criada! Faça login para continuar.");
      await navigate({ to: "/login" });
      return;
    }
    toast.success("Conta criada!");
    await navigate({ to: "/" });
  };

  return (
    <AuthLayout
      title="Criar Conta"
      side={{ title: "Já possui uma conta?", text: "Entre e continue assistindo.", to: "/login", action: "Login" }}
    >
      <form onSubmit={(e) => void submit(e)} className="flex w-1/2 flex-col gap-4 max-[800px]:w-3/4">
        <label className="relative block w-full">
          <User className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
          <input required minLength={2} maxLength={30} autoComplete="username" placeholder="Nome (único, aparece nas salas)" value={name} onChange={(e) => setName(e.target.value)} aria-describedby="name-hint" className={`${authInput} pl-9`} />
          <span id="name-hint" aria-live="polite" className={`mt-1 block min-h-4 text-[12.5px] ${nameCheck.message ? "text-red-400" : "text-emerald-400"}`}>
            {nameCheck.checking ? "" : nameCheck.message || (nameCheck.name.length >= 2 ? "Nome livre!" : "")}
          </span>
        </label>
        <label className="relative block w-full">
          <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
          <input type="email" required autoComplete="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className={`${authInput} pl-9`} />
        </label>
        <label className="relative block w-full">
          <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
          <input type="password" required autoComplete="new-password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className={`${authInput} pl-9`} />
        </label>
        <label className="relative block w-full">
          <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
          <input type="password" required autoComplete="new-password" placeholder="Confirmar senha" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={`${authInput} pl-9`} />
        </label>
        <p className="text-center text-xs text-muted-foreground">
          Ao se cadastrar você concorda com a{" "}
          <a href={PRIVACY} target="_blank" rel="noreferrer" className="underline">Política de Privacidade</a>.
        </p>
        <button disabled={busy} className={authButton}>{busy ? "Criando..." : "Cadastrar"}</button>
      </form>
    </AuthLayout>
  );
}
