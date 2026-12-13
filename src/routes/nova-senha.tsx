import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { AuthLayout, authButton, authInput, translateAuthError } from "@/components/site/AuthLayout";

export const Route = createFileRoute("/nova-senha")({
  head: () => ({
    meta: [
      { title: "Nova senha - Better Anime" },
      { name: "description", content: "Defina uma nova senha." },
      { property: "og:title", content: "Nova senha - Better Anime" },
      { property: "og:description", content: "Defina uma nova senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewPasswordPage,
});

// O link do e-mail abre esta página já com a sessão de recuperação.
function NewPasswordPage() {
  const { session, ready } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("A senha precisa ter pelo menos 6 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(translateAuthError(error.message));
      return;
    }
    toast.success("Senha alterada!");
    await navigate({ to: "/perfil" });
  };

  return (
    <AuthLayout title="Nova senha" side={{ title: "Lembrou a senha?", text: "Volte e faça login.", to: "/login", action: "Login" }}>
      {ready && !session ? (
        <p className="text-center text-sm text-muted-foreground">Link inválido ou expirado. Peça um novo em "Esqueceu sua senha?".</p>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="mx-auto flex w-full max-w-[400px] flex-col gap-4">
          <label className="relative block w-full">
            <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-black" />
            <input type="password" required autoComplete="new-password" placeholder="Nova senha" value={password} onChange={(e) => setPassword(e.target.value)} className={`${authInput} pl-9`} />
          </label>
          <button disabled={busy} className={authButton}>{busy ? "Salvando..." : "Salvar"}</button>
        </form>
      )}
    </AuthLayout>
  );
}
