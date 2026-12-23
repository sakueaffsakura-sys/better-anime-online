import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { appBridge, isApp } from "./appBridge";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

// Perfis da conta: os mesmos do app Android (tabela viewer_profiles). O perfil principal tem o mesmo id da conta
// e guarda a lista em user_library; os outros guardam em profile_library.
const ProfileRow = z.object({
  id: z.string(),
  name: z.string().catch(""),
  avatar_url: z.string().nullish().transform((v) => v ?? ""),
  setup_done: z.boolean().catch(true),
  has_pin: z.boolean().catch(false),
});
export type ViewerProfile = z.infer<typeof ProfileRow> & { isMain: boolean };

const COLS = "id,name,avatar_url,setup_done,has_pin";
export const MAX_PROFILES = 5;

const AvatarGroupRow = z.object({
  name: z.string().catch(""),
  position: z.number().catch(0),
  id: z.number().catch(0),
  avatar_images: z
    .array(z.object({ url: z.string(), position: z.number().catch(0), id: z.number().catch(0) }))
    .catch([]),
});
export type AvatarGroup = { name: string; urls: string[] };

/** Fotos de perfil liberadas no painel, separadas em colunas. */
export const avatarGalleryQuery = () => ({
  queryKey: ["avatar-gallery"],
  queryFn: async (): Promise<AvatarGroup[]> => {
    const { data, error } = await supabase()
      .from("avatar_groups")
      .select("name,position,id,avatar_images(url,position,id)")
      .order("position")
      .order("id");
    if (error) throw error;
    return z
      .array(AvatarGroupRow)
      .catch([])
      .parse(data)
      .map((g) => ({
        name: g.name,
        urls: g.avatar_images
          .toSorted((a, b) => a.position - b.position || a.id - b.id)
          .map((i) => i.url)
          .filter((u) => u.startsWith("https://")),
      }))
      .filter((g) => g.urls.length > 0);
  },
  staleTime: 5 * 60 * 1000,
});

const store = {
  get(kind: "local" | "session", key: string) {
    try {
      return (kind === "local" ? window.localStorage : window.sessionStorage).getItem(key);
    } catch {
      return null;
    }
  },
  set(kind: "local" | "session", key: string, value: string | null) {
    try {
      const s = kind === "local" ? window.localStorage : window.sessionStorage;
      if (value === null) s.removeItem(key);
      else s.setItem(key, value);
    } catch {
      // Sem armazenamento: a escolha vale só enquanto a página está aberta.
    }
  },
};

/** Recarregar a página dentro deste tempo não pede o perfil de novo. */
const RELOAD_MS = 60_000;
/** Fora do site (outra aba, outro app, celular bloqueado) por mais que isto: pede o perfil ao voltar. */
const AWAY_MS = 5 * 60_000;
const seenKey = (uid: string) => `ba_profile_seen:${uid}`;
const lastSeen = (uid: string) => Number(store.get("local", seenKey(uid))) || 0;

/** Faz o site perguntar "Quem vai assistir?" na próxima vez (usado ao entrar na conta). */
export function forgetProfileChoice(uid: string) {
  store.set("local", seenKey(uid), null);
}

const errorText = (e: unknown, fallback: string) => {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : "";
  if (/failed to fetch|network/i.test(m)) return "Sem conexão com o servidor.";
  return m || fallback;
};

type Ctx = {
  ready: boolean;
  profiles: ViewerProfile[];
  current: ViewerProfile | null;
  /** id usado para ler e gravar a lista (o da conta para o perfil principal). */
  libraryId: string | null;
  /** Mostra "Quem vai assistir?" (ao entrar na conta, ao abrir o site de novo e ao voltar depois de um tempo fora). */
  choosing: boolean;
  needsSetup: boolean;
  openPicker: () => void;
  closePicker: () => void;
  choose: (id: string) => void;
  create: (name: string, avatar: string) => Promise<ViewerProfile>;
  edit: (id: string, name: string, avatar: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  checkPin: (id: string, pin: string) => Promise<boolean>;
  setPin: (id: string, pin: string, current: string | null) => Promise<void>;
  forgotPin: (id: string, accountPassword: string) => Promise<void>;
};

const ProfileContext = createContext<Ctx | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const email = session?.user.email ?? "";
  const qc = useQueryClient();
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);

  const query = useQuery({
    queryKey: ["viewer-profiles", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("viewer_profiles")
        .select(COLS)
        .eq("user_id", userId ?? "")
        .order("position")
        .order("created_at");
      if (error) throw error;
      return z
        .array(ProfileRow)
        .catch([])
        .parse(data)
        .map((p) => ({ ...p, name: p.name.slice(0, 30), isMain: p.id === userId }));
    },
    staleTime: 60 * 1000,
  });
  const profiles = useMemo(() => query.data ?? [], [query.data]);

  // Ao entrar na conta, ao abrir o site de novo e ao voltar depois de um tempo fora: pergunta quem vai assistir.
  // Recarregar a página logo em seguida não pergunta de novo.
  useEffect(() => {
    if (!userId) {
      setCurrentId(null);
      setChoosing(false);
      return;
    }
    // Dentro do app Android: o perfil já foi escolhido no app.
    const fromApp = appBridge()?.profileId() ?? "";
    if (fromApp) {
      setCurrentId(fromApp);
      setChoosing(false);
      return;
    }
    setCurrentId(store.get("local", `ba_profile:${userId}`) ?? userId);
    setChoosing(Date.now() - lastSeen(userId) > RELOAD_MS);
  }, [userId]);

  // Marca "ainda está no site" enquanto a página está à vista; ao voltar depois de AWAY_MS fora, pede o perfil.
  useEffect(() => {
    if (!userId || choosing || isApp()) return;
    const mark = () => store.set("local", seenKey(userId), String(Date.now()));
    const onVisibility = () => {
      if (document.visibilityState === "hidden") mark();
      else if (Date.now() - lastSeen(userId) > AWAY_MS) setChoosing(true);
      else mark();
    };
    mark();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") mark();
    }, 20_000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", mark);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", mark);
    };
  }, [userId, choosing]);

  const current = profiles.find((p) => p.id === currentId) ?? profiles.find((p) => p.isMain) ?? null;
  // Perfil guardado que foi apagado (no app ou em outro navegador): volta para o principal.
  useEffect(() => {
    if (userId && query.isSuccess && currentId && !profiles.some((p) => p.id === currentId)) setCurrentId(userId);
  }, [userId, query.isSuccess, currentId, profiles]);

  const refresh = useCallback(() => qc.invalidateQueries({ queryKey: ["viewer-profiles", userId] }), [qc, userId]);

  const choose = useCallback(
    (id: string) => {
      if (!userId) return;
      setCurrentId(id);
      store.set("local", `ba_profile:${userId}`, id);
      store.set("local", seenKey(userId), String(Date.now()));
      setChoosing(false);
    },
    [userId],
  );

  const value = useMemo<Ctx>(() => {
    const ensure = () => {
      if (!userId) throw new Error("Entre na sua conta.");
      return userId;
    };
    return {
      ready: !userId || query.isFetched,
      profiles,
      current,
      libraryId: current?.id ?? userId,
      choosing: !!userId && choosing,
      needsSetup: !!userId && profiles.find((p) => p.isMain)?.setup_done === false,
      openPicker: () => setChoosing(true),
      closePicker: () => {
        if (userId) store.set("local", seenKey(userId), String(Date.now()));
        setChoosing(false);
      },
      choose,
      create: async (name, avatar) => {
        const uid = ensure();
        if (profiles.length >= MAX_PROFILES) throw new Error(`Cada conta pode ter até ${MAX_PROFILES} perfis.`);
        const { data, error } = await supabase()
          .from("viewer_profiles")
          .insert({ user_id: uid, name: name.trim().slice(0, 30), avatar_url: avatar })
          .select(COLS)
          .single();
        if (error) throw new Error(errorText(error, "Erro ao criar o perfil."));
        await refresh();
        const row = ProfileRow.parse(data);
        return { ...row, isMain: false };
      },
      edit: async (id, name, avatar) => {
        const uid = ensure();
        const { error } = await supabase()
          .from("viewer_profiles")
          .update({ name: name.trim().slice(0, 30), avatar_url: avatar, setup_done: true })
          .eq("id", id);
        if (error) throw new Error(errorText(error, "Erro ao salvar o perfil."));
        // A foto do perfil principal também é a da conta (comentários e app).
        if (id === uid) await supabase().from("profiles").update({ avatar_url: avatar }).eq("id", uid);
        await refresh();
        await qc.invalidateQueries({ queryKey: ["profile", uid] });
      },
      remove: async (id) => {
        const uid = ensure();
        if (id === uid) throw new Error("O perfil principal não pode ser apagado.");
        const { error } = await supabase().from("viewer_profiles").delete().eq("id", id);
        if (error) throw new Error(errorText(error, "Erro ao apagar o perfil."));
        if (currentId === id) choose(uid);
        await refresh();
      },
      checkPin: async (id, pin) => {
        if (!/^\d{4}$/.test(pin)) throw new Error("A senha tem 4 números.");
        const { data, error } = await supabase().rpc("check_profile_pin", { p_profile: id, p_pin: pin });
        if (error) throw new Error(errorText(error, "Erro ao conferir a senha."));
        return data === true;
      },
      setPin: async (id, pin, cur) => {
        if (pin && !/^\d{4}$/.test(pin)) throw new Error("A senha do perfil deve ter 4 números.");
        const { data, error } = await supabase().rpc("set_profile_pin", { p_profile: id, p_pin: pin, p_current: cur });
        if (error) throw new Error(errorText(error, "Erro ao salvar a senha."));
        if (data !== "ok") throw new Error("Senha atual do perfil incorreta.");
        await refresh();
      },
      forgotPin: async (id, accountPassword) => {
        if (!accountPassword) throw new Error("Digite a senha da conta.");
        // Entrar de novo gera um acesso com "senha digitada agora", que o servidor exige para tirar a senha do perfil.
        const { error: signError } = await supabase().auth.signInWithPassword({ email, password: accountPassword });
        if (signError) throw new Error(/invalid/i.test(signError.message) ? "Senha da conta incorreta." : signError.message);
        const { error } = await supabase().rpc("reset_profile_pin", { p_profile: id });
        if (error) throw new Error(errorText(error, "Erro ao tirar a senha."));
        await refresh();
      },
    };
  }, [userId, email, query.isFetched, profiles, current, currentId, choosing, choose, refresh, qc]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfiles(): Ctx {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfiles fora do ProfileProvider");
  return ctx;
}
