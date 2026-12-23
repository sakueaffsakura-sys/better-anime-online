// Modo app: o app Android abre páginas do site (salas, amigos, perfis) dentro dele, numa WebView.
// O app põe na página o objeto window.BAApp; com ele o site usa a conta já aberta no app (sem pedir
// login), o perfil escolhido no app e esconde o cabeçalho e o rodapé.

type Bridge = {
  /** Token de acesso atual da conta do app (o app renova sozinho). */
  token(): string;
  userId(): string;
  email(): string;
  /** Perfil escolhido no app (lista "Continuar assistindo" de cada perfil). */
  profileId(): string;
  share?(text: string, url: string): void;
  close?(): void;
};

declare global {
  interface Window {
    BAApp?: Bridge;
  }
}

export function appBridge(): Bridge | null {
  if (typeof window === "undefined") return null;
  const b = window.BAApp;
  return b && typeof b.token === "function" ? b : null;
}

export const isApp = () => appBridge() !== null;

/** Token da conta do app (vazio fora do app ou se a conta saiu). */
export function appToken(): string {
  try {
    return appBridge()?.token() ?? "";
  } catch {
    return "";
  }
}
