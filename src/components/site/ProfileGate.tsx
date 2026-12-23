import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isApp } from "@/lib/appBridge";
import { useAuth } from "@/lib/auth";
import { MAX_PROFILES, useProfiles, type ViewerProfile } from "@/lib/profiles";
import { supabase } from "@/lib/supabase";
import { ProfileAvatar } from "./ProfileAvatar";
import { field, PinInput, ProfileBackdrop, ProfileEditor, screen } from "./ProfileEditor";

type Editing = { profile: ViewerProfile | null; pin: string | null };

/**
 * Antes do site: "Crie seu perfil" (primeira vez) e "Quem vai assistir?" (ao entrar na conta, ao abrir o site de novo
 * e ao voltar depois de alguns minutos fora).
 * Cada perfil tem a sua lista de favoritos, completos, histórico e episódios vistos.
 */
export function ProfileGate({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { ready, needsSetup, choosing, profiles, closePicker } = useProfiles();
  const main = profiles.find((p) => p.isMain) ?? null;
  // Dentro do app Android o perfil já vem escolhido do app.
  const show = !!session && ready && (needsSetup || choosing) && !isApp();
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

// Cor do anel de cada perfil, na ordem em que aparecem.
const RINGS = ["#35c6c1", "#f08a4b", "#e0607e", "#9b7bf0", "#f2c94c"];

type Next = "choose" | "edit" | "delete";
type Locked = { profile: ViewerProfile; next: Next };

function ProfilePicker() {
  const { profiles, current, choose, closePicker } = useProfiles();
  const [managing, setManaging] = useState(false);
  const [locked, setLocked] = useState<Locked | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<ViewerProfile | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !locked && !editing && !deleting) closePicker();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, editing, deleting, closePicker]);

  if (editing) return <ProfileEditor profile={editing.profile} knownPin={editing.pin} onDone={() => setEditing(null)} />;

  const go = (p: ViewerProfile, next: Next, pin: string | null) => {
    if (next === "choose") choose(p.id);
    else if (next === "edit") setEditing({ profile: { ...p, has_pin: pin !== null }, pin });
    else setDeleting(p);
  };
  const open = (p: ViewerProfile, next: Next) => (p.has_pin ? setLocked({ profile: p, next }) : go(p, next, null));

  return (
    <div className={screen} role="dialog" aria-modal="true" aria-labelledby="who-title">
      <ProfileBackdrop />
      <div className="mx-auto flex min-h-full max-w-[1040px] flex-col items-center justify-center px-4 py-14">
        <h1 id="who-title" className="text-center text-[28px] font-bold tracking-tight drop-shadow sm:text-[40px]">{managing ? "Gerenciar perfis" : "Quem vai assistir?"}</h1>
        <p className="mt-2 h-5 text-center text-[14px] text-white/60">{managing ? "Toque num perfil para editar o nome, a foto ou a senha." : ""}</p>
        <ul className="mt-9 flex flex-wrap justify-center gap-x-5 gap-y-8 sm:gap-x-9">
          {profiles.map((p, i) => (
            <ProfileTile
              key={p.id}
              profile={p}
              ring={RINGS[i % RINGS.length] ?? "#fff"}
              active={!managing && p.id === current?.id}
              managing={managing}
              onOpen={() => open(p, managing ? "edit" : "choose")}
              onBadge={() => open(p, p.isMain ? "edit" : "delete")}
            />
          ))}
          {profiles.length < MAX_PROFILES && (
            <li className="flex w-[104px] flex-col items-center sm:w-[160px]">
              <button type="button" onClick={() => setEditing({ profile: null, pin: null })} className="group flex flex-col items-center" aria-label="Adicionar perfil">
                <span className="flex h-[96px] w-[96px] items-center justify-center rounded-full bg-black/45 shadow-[0_0_0_3px_var(--ba-hover)] backdrop-blur-sm transition group-hover:scale-105 group-hover:bg-black/60 sm:h-[150px] sm:w-[150px]">
                  <Plus className="h-12 w-12 sm:h-16 sm:w-16" strokeWidth={1.75} />
                </span>
                <span className="mt-3 text-[15px] font-semibold text-white/85 group-hover:text-white sm:text-[18px]">Adicionar novo</span>
              </button>
            </li>
          )}
        </ul>
        <button type="button" onClick={() => setManaging((v) => !v)} className="mt-14 h-12 min-w-[180px] rounded-full border-2 border-white/90 px-8 text-[15px] font-bold uppercase tracking-wide transition hover:bg-white hover:text-black">
          {managing ? "Pronto" : "Gerenciar perfis"}
        </button>
        {!managing && (
          <button
            type="button"
            onClick={() => {
              void supabase().auth.signOut();
              toast.success("Você saiu da conta.");
            }}
            className="mt-5 text-[15px] font-semibold text-white/70 hover:text-white"
          >
            Sair da conta
          </button>
        )}
      </div>
      {locked && (
        <PinDialog
          profile={locked.profile}
          onClose={() => setLocked(null)}
          onUnlocked={(pin) => {
            const { profile, next } = locked;
            setLocked(null);
            go(profile, next, pin);
          }}
        />
      )}
      {deleting && <DeleteDialog profile={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}

function ProfileTile({ profile: p, ring, active, managing, onOpen, onBadge }: { profile: ViewerProfile; ring: string; active: boolean; managing: boolean; onOpen: () => void; onBadge: () => void }) {
  const badge = "absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#2b2c34]/90 shadow-lg backdrop-blur-sm sm:bottom-2 sm:right-2 sm:h-10 sm:w-10";
  return (
    <li className="flex w-[104px] flex-col items-center sm:w-[160px]">
      <div className="group relative">
        <button type="button" onClick={onOpen} className="block rounded-full transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white" aria-label={`${managing ? "Editar" : "Entrar no perfil"} ${p.name}${p.has_pin ? " (com senha)" : ""}`}>
          <span className="hidden sm:flex"><ProfileAvatar url={p.avatar_url} size={150} ring={active ? 4 : 3} ringColor={active ? "var(--ba-hover)" : ring} /></span>
          <span className="flex sm:hidden"><ProfileAvatar url={p.avatar_url} size={96} ring={active ? 3 : 2} ringColor={active ? "var(--ba-hover)" : ring} /></span>
        </button>
        {managing ? (
          <button type="button" onClick={onBadge} className={`${badge} transition hover:bg-[#3a3b45]`} aria-label={p.isMain ? `Editar ${p.name}` : `Apagar ${p.name}`}>
            {p.isMain ? <Pencil className="h-4 w-4 sm:h-5 sm:w-5" /> : <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />}
          </button>
        ) : (
          p.has_pin && (
            <span className={badge} aria-hidden="true">
              <Lock className="h-4 w-4" />
            </span>
          )
        )}
      </div>
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={onOpen} className="mt-3 max-w-full truncate text-[15px] font-semibold text-white/85 hover:text-white sm:text-[18px]">{p.name}</button>
    </li>
  );
}

function DeleteDialog({ profile, onClose }: { profile: ViewerProfile; onClose: () => void }) {
  const { remove } = useProfiles();
  const [busy, setBusy] = useState(false);
  const del = async () => {
    setBusy(true);
    try {
      await remove(profile.id);
      toast.success("Perfil apagado.");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao apagar o perfil.");
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="z-[80] max-w-sm border-[var(--line)] bg-[var(--surface-2)] text-white">
        <DialogHeader>
          <DialogTitle>Apagar o perfil {profile.name}?</DialogTitle>
          <DialogDescription className="text-white/60">Os favoritos, completos e o histórico dele serão apagados. Os outros perfis não mudam.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
          <button type="button" disabled={busy} onClick={() => void del()} className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold hover:bg-red-500 disabled:opacity-50">
            {busy ? "Apagando…" : "Apagar"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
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
