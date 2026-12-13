import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type Side = { title: string; text: string; to: "/login" | "/registrar"; action: string };

// Layout clássico: painel azul à esquerda e formulário à direita.
export function AuthLayout({ title, side, children }: { title: string; side: Side; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid overflow-hidden rounded-md md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="flex flex-col items-center justify-center gap-3 bg-primary px-6 py-10 text-center text-primary-foreground">
          <h2 className="text-2xl font-light">{side.title}</h2>
          <p className="text-sm opacity-90">{side.text}</p>
          <Link to={side.to} className="mt-4 rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black hover:bg-white/90">
            {side.action}
          </Link>
        </div>
        <div className="bg-card px-6 py-10 md:px-16">
          <h1 className="mb-6 text-center text-2xl font-light">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

export const authInput =
  "h-11 w-full rounded-sm border border-input bg-white px-3 text-sm text-black outline-hidden placeholder:text-neutral-500 focus:border-primary";
export const authButton =
  "mx-auto block w-40 rounded-full bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60";

export function translateAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Faça login.";
  if (m.includes("password") && m.includes("6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return message;
}
