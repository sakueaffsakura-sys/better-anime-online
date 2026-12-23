import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { appBridge, appToken, isApp } from "./appBridge";
import { supabase } from "./supabase";

type AuthState = { session: Session | null; ready: boolean };
const AuthContext = createContext<AuthState>({ session: null, ready: false });

/** Sessão da conta aberta no app Android (modo app): só o que o site usa (id, e-mail e token). */
function appSession(): Session | null {
  const b = appBridge();
  if (!b) return null;
  const token = appToken();
  const id = b.userId();
  if (!token || !id) return null;
  return {
    access_token: token,
    refresh_token: "",
    expires_in: 3600,
    token_type: "bearer",
    user: { id, email: b.email(), aud: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "" },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, ready: false });
  useEffect(() => {
    if (isApp()) {
      // O app renova o token: relê a cada minuto para quem usa session.access_token ter o atual.
      const read = () =>
        setState((old) => {
          const next = appSession();
          return old.ready && old.session?.access_token === next?.access_token ? old : { session: next, ready: true };
        });
      read();
      const t = window.setInterval(read, 60_000);
      return () => window.clearInterval(t);
    }
    const sb = supabase();
    const { data } = sb.auth.onAuthStateChange((_e, session) => setState({ session, ready: true }));
    sb.auth
      .getSession()
      .then(({ data: d }) => setState({ session: d.session, ready: true }))
      .catch(() => setState({ session: null, ready: true }));
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
