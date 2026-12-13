import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type Side = { title: string; text: string; to: "/login" | "/registrar"; action: string };

// Layout clássico: painel azul à esquerda e formulário à direita.
export function AuthLayout({ title, side, children }: { title: string; side: Side; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-146px-88px)] max-w-[1140px] items-center px-4 xl:px-0 pb-10">
      <div className="flex w-full overflow-hidden rounded-[7px]">
        <div className="flex w-[30%] flex-col items-center justify-center bg-[#0d2fa7] px-6 py-10 text-center text-white max-[800px]:hidden">
          <h2 className="pb-1.5 text-2xl font-extralight max-lg:text-base">{side.title}</h2>
          <p className="pb-[30px] font-extralight max-lg:text-[14.4px]">{side.text}</p>
          <Link to={side.to} className="rounded-[21px] border border-white bg-white px-5 py-2.5 text-black transition-colors duration-[600ms] hover:bg-transparent hover:text-white max-lg:mt-2.5 max-lg:px-[35px] max-lg:py-2 max-lg:text-[14.4px]">
            {side.action}
          </Link>
        </div>
        <div className="flex w-[70%] flex-col items-center justify-center bg-[#1c1c1c] px-6 py-10 max-[800px]:w-full">
          <h1 className="pb-5 text-center text-2xl font-light">{title}</h1>
          {children}
          {/* Sem o painel azul (telas até 800px, como no clássico), o atalho fica abaixo do formulário. */}
          <Link to={side.to} className="mt-[25px] text-[14.4px] text-white/70 hover:text-white min-[801px]:hidden">
            {side.title} {side.action}
          </Link>
        </div>
      </div>
    </div>
  );
}

export const authInput =
  "h-11 w-full rounded-none border-0 bg-white px-3 text-[15px] text-black outline-hidden placeholder:text-neutral-500 focus:ring-2 focus:ring-primary";
export const authButton =
  "self-center rounded-[21px] border border-[#0d2fa7] bg-[#0d2fa7] px-[60px] py-2.5 text-white transition-colors duration-[600ms] hover:border-[#092071] hover:bg-[#132a7d] disabled:opacity-60 max-lg:mt-2.5 max-lg:px-[35px] max-lg:py-2 max-lg:text-[14.4px] max-[800px]:px-14";

export function translateAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Faça login.";
  if (m.includes("password") && m.includes("6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return message;
}
