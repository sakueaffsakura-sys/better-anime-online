import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type Side = { title: string; text: string; to: "/login" | "/registrar"; action: string };

// Layout clássico: painel azul à esquerda e formulário à direita.
export function AuthLayout({ title, side, children }: { title: string; side: Side; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-16 pt-0">
      <div className="grid min-h-[480px] overflow-hidden rounded-[6px] md:grid-cols-[342px_minmax(0,1fr)]">
        <div className="flex flex-col items-center justify-center gap-2 bg-[#0d33a6] px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-light">{side.title}</h2>
          <p className="text-[15px]">{side.text}</p>
          <Link to={side.to} className="mt-6 rounded-full bg-white px-5 py-3 text-[15px] text-black hover:bg-white/90">
            {side.action}
          </Link>
        </div>
        <div className="flex flex-col justify-center bg-[#1b1b1f] px-6 py-10 md:px-16">
          <h1 className="mb-6 text-center text-2xl font-light">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

export const authInput =
  "h-11 w-full rounded-none border-0 bg-white px-3 text-[15px] text-black outline-hidden placeholder:text-neutral-500 focus:ring-2 focus:ring-primary";
export const authButton =
  "mx-auto mt-2 block w-40 rounded-full bg-[#0d33a6] py-3 text-[15px] text-white hover:bg-primary disabled:opacity-60";

export function translateAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Faça login.";
  if (m.includes("password") && m.includes("6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return message;
}
