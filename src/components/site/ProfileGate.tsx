import { Lock, Pencil, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { MAX_PROFILES, useProfiles, type ViewerProfile } from "@/lib/profiles";
import { supabase } from "@/lib/supabase";
import { ProfileAvatar } from "./ProfileAvatar";
import { field, PinInput, ProfileEditor, screen } from "./ProfileEditor";

type Editing = { profile: ViewerProfile | null; pin: string | null };

/**
 * Antes do site: "Crie seu perfil" (primeira vez) e "Quem vai assistir?" (ao entrar na conta e a cada aba nova).
 * Cada perfil tem a sua lista de favoritos, completos, histórico e episódios vistos.
 */
export function ProfileGate({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { ready, needsSetup, choosing, profiles, closePicker } = useProfiles();
  const main = profiles.find((p) => p.isMain) ?? null;
  const show = !!session && ready && (needsSetup || choosing);
  // Tela por cima do site: trava a rolagem da página de trás.
  useEffect(() => {
    if (!show) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [show]);
  return (
    <>
      {children}
      {show && needsSetup && main && <ProfileEditor profile={main} knownPin={null} setup onDone={closePicker} />}
      {show && !needsSetup && <ProfilePicker />}
    </>
  );
}

function ProfilePicker() {
  const { profiles, current, choose, closePicker } = useProfiles();
  const [managing, setManaging] = useState(false);
  const [locked, setLocked] = useState<ViewerProfile | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !locked && !editing) closePicker();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, editing, closePicker]);

  if (editing) return <ProfileEditor profile={editing.profile} knownPin={editing.pin} onDone={() => setEditing(null)} />;

  const tap = (p: ViewerProfile) => {
    if (p.has_pin) setLocked(p);
    else if (managing) setEditing({ profile: p, pin: null });
    else choose(p.id);
  };

  return (
    <div className={screen} role="dialog" aria-modal="true" aria-labelledby="who-title">
      <div className="mx-auto flex min-h-full max-w-[900px] flex-col items-center justify-center px-5 py-14">
        <h1 id="who-title" className="text-center text-[30px] font-bold sm:text-[40px]">{managing ? "Gerenciar perfis" : "Quem vai assistir?"}</h1>
        <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-8 sm:gap-x-12">
          {profiles.map((p) => {
            const active = p.id === current?.id;
            return (
              <li key={p.id}>
                <button type="button" onClick={() => tap(p)} className="group flex w-[130px] flex-col items-center sm:w-[150px]" aria-label={`${managing ? "Editar" : "Entrar no perfil"} ${p.name}${p.has_pin ? " (com senha)" : ""}`}>
                  <span className="relative rounded-full transition group-hover:scale-105">
                    <ProfileAvatar url={p.avatar_url} size={124} ring={3} ringColor={active && !managing ? "var(--ba)" : "#fff"} />
                    {managing && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55"><Pencil className="h-9 w-9" /></span>
                    )}
                    {p.has_pin && (
                      <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0b0c12] bg-white text-black"><Lock className="h-4 w-4" /></span>
                    )}
                  </span>
                  <span className="mt-3 max-w-full truncate text-[17px] font-semibold text-white/85 group-hover:text-white">{p.name}</span>
                </button>
              </li>
            );
          })}
          {profiles.length < MAX_PROFILES && (
            <li>
              <button type="button" onClick={() => setEditing({ profile: null, pin: null })} className="group flex w-[130px] flex-col items-center sm:w-[150px]">
                <span className="flex h-[124px] w-[124px] items-center justify-center rounded-full bg-black ring-[3px] ring-white transition group-hover:scale-105">
                  <Plus className="h-14 w-14" />
                </span>
                <span className="mt-3 text-[17px] font-semibold text-white/85 group-hover:text-white">Adicionar perfil</span>
              </button>
            </li>
          )}
        </ul>
        <button type="button" onClick={() => setManaging((v) => !v)} className="mt-12 h-12 w-full max-w-[420px] rounded-full border-2 border-white text-[17px] font-semibold transition hover:bg-white hover:text-black">
          {managing ? "Concluído" : "Gerenciar perfis"}
        </button>
        <button
          type="button"
          onClick={() => {
            void supabase().auth.signOut();
            toast.success("Você saiu da conta.");
          }}
          className="mt-5 text-[16px] font-semibold text-white/80 hover:text-white"
        >
          Sair da conta
        </button>
      </div>
      {locked && (
        <PinDialog
          profile={locked}
          onClose={() => setLocked(null)}
          onUnlocked={(pin) => {
            const p = locked;
            setLocked(null);
            if (managing) setEditing({ profile: { ...p, has_pin: pin !== null }, pin });
            else choose(p.id);
          }}
        />
      )}
    </div>
  );
}

/** Pede a senha de 4 números do perfil. [onUnlocked] recebe a senha, ou null quando foi tirada em "Esqueci a senha". */
function PinDialog({ profile, onClose, onUnlocked }: { profile: ViewerProfile; onClose: () => void; onUnlocked: (pin: string | null) => void }) {
  const { checkPin, forgotPin } = useProfiles();
  const [pin, setPin] = useState("");
  const [forgot, setForgot] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (value = pin) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (forgot) {
        await forgotPin(profile.id, password);
        toast.success("Senha do perfil tirada.");
        onUnlocked(null);
      } else if (await checkPin(profile.id, value)) {
        onUnlocked(value);
      } else {
        setError("Senha incorreta.");
        setPin("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao conferir a senha.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="z-[80] max-w-sm border-[var(--line)] bg-[var(--surface-2)] text-white">
        <DialogHeader>
          <DialogTitle>{forgot ? "Esqueci a senha do perfil" : `Senha do perfil ${profile.name}`}</DialogTitle>
          <DialogDescription className="text-white/60">
            {forgot ? "Digite a senha da sua conta para tirar a senha deste perfil." : "Digite os 4 números para entrar."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="grid gap-3"
        >
          {forgot ? (
            <input type="password" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha da conta" className={field} />
          ) : (
            <PinInput
              autoFocus
              value={pin}
              placeholder="4 números"
              onChange={(v) => {
                setPin(v);
                if (v.length === 4) void submit(v);
              }}
            />
          )}
          {error && <p className="text-sm text-red-300">{error}</p>}
          <div className="flex items-center justify-between gap-3">
            {!forgot ? (
              <button type="button" onClick={() => { setForgot(true); setError(""); }} className="text-sm text-[var(--ba-text)] hover:underline">Esqueci a senha</button>
            ) : <span />}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} disabled={busy} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
              <button disabled={busy} className="rounded-full bg-[var(--ba)] px-5 py-2 text-sm font-semibold hover:bg-[var(--ba-hover)] disabled:opacity-50">
                {busy ? "…" : forgot ? "Tirar senha" : "Entrar"}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
