import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type Side = { title: string; text: string; to: "/login" | "/registrar"; action: string };

// Entrar / Cadastrar: cartão escuro no centro, com o atalho para a outra tela embaixo.
export function AuthLayout({ title, side, children }: { title: string; side: Side; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px-180px)] max-w-[1280px] items-center justify-center px-4 py-12">
      <div className="w-full max-w-[440px] rounded-3xl border border-[var(--line)] bg-[var(--surface)]/95 p-7 shadow-2xl backdrop-blur sm:p-9">
        <h1 className="text-center text-[26px] font-extrabold tracking-tight">{title}</h1>
        <p className="mb-7 mt-1 text-center text-[14px] text-[var(--dim)]">Sua lista e seus perfis iguais no site e no app.</p>
        <div className="flex flex-col items-stretch">{children}</div>
        <p className="mt-7 text-center text-[14px] text-white/60">
          {side.title}{" "}
          <Link to={side.to} className="font-semibold text-[var(--ba-text)] hover:underline">{side.action}</Link>
        </p>
      </div>
    </div>
  );
}

export const authInput =
  "h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 text-[15px] text-white outline-hidden placeholder:text-white/40 focus:border-[var(--ba)]";
export const authButton =
  "h-12 w-full rounded-full bg-[var(--ba)] text-[15.5px] font-semibold text-white transition hover:bg-[var(--ba-hover)] disabled:opacity-60";

export function translateAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Não foi possível entrar agora. Tente de novo em instantes.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Faça login.";
  if (m.includes("password") && m.includes("6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return message;
}
