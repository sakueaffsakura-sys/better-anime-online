import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { appToken, isApp } from "./appBridge";

const URL = "https://rexhwwqjmblsmwfyfnwo.supabase.co";
const KEY = "sb_publishable_cSHuHcGW0-zy9Wl4rA-15A_Nq4pNTkG";
/** Endereço do projeto e chave pública (para pedidos com keepalive ao fechar a aba). */
export const SUPABASE_URL = URL;
export const SUPABASE_KEY = KEY;
const REMEMBER = "ba_remember";

let client: SupabaseClient | null = null;

function store(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/** "Lembrar de mim": desmarcado, a sessão fica só nesta aba e some ao fechar o navegador. */
export function setRemember(on: boolean) {
  store("local")?.setItem(REMEMBER, on ? "1" : "0");
}

const remember = () => store("local")?.getItem(REMEMBER) !== "0";

const authStorage = {
  getItem: (key: string) => store("local")?.getItem(key) ?? store("session")?.getItem(key) ?? null,
  setItem: (key: string, value: string) => {
    const keep = remember();
    store(keep ? "local" : "session")?.setItem(key, value);
    store(keep ? "session" : "local")?.removeItem(key);
  },
  removeItem: (key: string) => {
    store("local")?.removeItem(key);
    store("session")?.removeItem(key);
  },
};

export function supabase() {
  // Dentro do app Android: usa o token da conta aberta no app (o app renova). Sem login no site.
  if (!client && isApp()) {
    client = createClient(URL, KEY, { accessToken: async () => appToken() || null });
    return client;
  }
  client ??= createClient(URL, KEY, {
    auth: {
      persistSession: typeof window !== "undefined",
      autoRefreshToken: true,
      ...(typeof window !== "undefined" ? { storage: authStorage } : {}),
    },
  });
  return client;
}
