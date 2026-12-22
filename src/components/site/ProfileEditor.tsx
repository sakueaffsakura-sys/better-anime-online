import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Lock, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { avatarGalleryQuery, useProfiles, type ViewerProfile } from "@/lib/profiles";
import { ProfileAvatar } from "./ProfileAvatar";

export const screen = "fixed inset-0 z-[60] overflow-y-auto bg-[radial-gradient(ellipse_at_top,#152040_0%,#0b0c12_60%)] text-white";
export const field =
  "h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-4 text-[16px] text-white outline-hidden placeholder:text-white/40 focus:border-[var(--ba)]";

export function PinInput({ value, onChange, placeholder, autoFocus = false }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <input
      type="password"
      inputMode="numeric"
      autoComplete="off"
      maxLength={4}
      autoFocus={autoFocus}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
      className={`${field} tracking-[0.5em] placeholder:tracking-normal`}
    />
  );
}

/** "Escolha uma foto": as colunas e fotos cadastradas no painel. */
export function AvatarPicker({ selected, onPick, onBack }: { selected: string; onPick: (url: string) => void; onBack: () => void }) {
  const gallery = useQuery(avatarGalleryQuery());
  return (
    <div className={`${screen} z-[70] bg-black`} role="dialog" aria-modal="true" aria-label="Escolha uma foto">
      <div className="mx-auto max-w-[1100px] px-4 pb-12 pt-4 sm:px-8">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
            <ArrowLeft className="h-6 w-6" />
          </button>
          <h1 className="text-[22px] font-bold">Escolha uma foto</h1>
        </div>
        {gallery.isPending && <p className="mt-16 text-center text-white/60">Carregando fotos…</p>}
        {gallery.isError && (
          <div className="mt-16 text-center">
            <p className="text-white/60">Não foi possível carregar as fotos.</p>
            <button type="button" onClick={() => void gallery.refetch()} className="mt-3 text-[var(--ba-text)] hover:underline">Tentar de novo</button>
          </div>
        )}
        {gallery.data?.length === 0 && <p className="mt-16 text-center text-white/60">Ainda não há fotos de perfil disponíveis.</p>}
        {gallery.data?.map((g) => (
          <section key={g.name} className="mt-8">
            <h2 className="mb-4 text-[20px] font-bold">{g.name}</h2>
            <div className="no-scrollbar flex gap-4 overflow-x-auto px-1 py-1.5 sm:flex-wrap sm:overflow-visible">
              {g.urls.map((url) => {
                const chosen = url === selected;
                return (
                  <button key={url} type="button" onClick={() => onPick(url)} aria-pressed={chosen} aria-label={chosen ? "Foto escolhida" : "Escolher esta foto"} className="relative shrink-0 rounded-full transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--ba)]">
                    <ProfileAvatar url={url} size={92} ring={chosen ? 4 : 3} ringColor={chosen ? "var(--ba)" : "#fff"} />
                    {chosen && (
                      <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-[var(--ba)]">
                        <Check className="h-4 w-4" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Criar, editar ou configurar pela primeira vez um perfil (nome, foto e senha opcional de 4 números). */
export function ProfileEditor({ profile, knownPin, setup = false, onDone }: { profile: ViewerProfile | null; knownPin: string | null; setup?: boolean; onDone: () => void }) {
  const { create, edit, remove, setPin } = useProfiles();
  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar_url ?? "");
  const [picking, setPicking] = useState(profile === null);
  const hadPin = profile?.has_pin ?? false;
  const [pinOn, setPinOn] = useState(hadPin);
  const [changing, setChanging] = useState(!hadPin);
  const [pin, setPinValue] = useState("");
  const [pin2, setPin2] = useState("");
  const [busy, setBusy] = useState(false);
  const [askDelete, setAskDelete] = useState(false);

  const save = async () => {
    const settingPin = pinOn && changing;
    const invalid = !name.trim()
      ? "Dê um nome ao perfil."
      : settingPin && pin.length !== 4
        ? "A senha precisa de 4 números."
        : settingPin && pin !== pin2
          ? "As senhas não são iguais."
          : "";
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setBusy(true);
    try {
      const id = profile ? (await edit(profile.id, name, avatar), profile.id) : (await create(name, avatar)).id;
      if (settingPin) await setPin(id, pin, knownPin);
      else if (!pinOn && hadPin) await setPin(id, "", knownPin);
      toast.success(setup ? "Perfil criado!" : profile ? "Perfil salvo." : "Perfil criado.");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar o perfil.");
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      await remove(profile.id);
      toast.success("Perfil apagado.");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao apagar o perfil.");
    } finally {
      setBusy(false);
      setAskDelete(false);
    }
  };

  if (picking) return <AvatarPicker selected={avatar} onPick={(u) => { setAvatar(u); setPicking(false); }} onBack={() => setPicking(false)} />;

  return (
    <div className={screen} role="dialog" aria-modal="true" aria-label={setup ? "Crie seu perfil" : "Editar perfil"}>
      <div className="mx-auto max-w-[460px] px-5 pb-12 pt-6">
        <div className="flex items-center gap-2">
          {!setup && (
            <button type="button" onClick={onDone} aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
              <ArrowLeft className="h-6 w-6" />
            </button>
          )}
          <h1 className="text-[24px] font-bold">{setup ? "Crie seu perfil" : profile ? "Editar perfil" : "Novo perfil"}</h1>
        </div>
        {setup && (
          <p className="mt-3 text-[14.5px] leading-6 text-white/70">
            Agora cada pessoa pode ter o seu perfil, com a própria lista de favoritos, completos e histórico. Escolha o nome e a foto do seu.
          </p>
        )}
        <div className="mt-8 flex justify-center">
          <button type="button" onClick={() => setPicking(true)} className="relative rounded-full" aria-label="Trocar foto">
            <ProfileAvatar url={avatar} size={140} />
            <span className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#0b0c12] bg-[var(--ba)]">
              <Pencil className="h-4 w-4" />
            </span>
          </button>
        </div>
        <label className="mt-8 block text-[13px] text-white/60" htmlFor="profile-name">Nome do perfil</label>
        <input id="profile-name" value={name} maxLength={30} placeholder="Ex.: Maria" onChange={(e) => setName(e.target.value)} className={`${field} mt-1.5`} />

        <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
          <label className="flex cursor-pointer items-center gap-3">
            <Lock className="h-5 w-5 shrink-0 text-[var(--ba-text)]" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-semibold">Senha do perfil</span>
              <span className="block text-[12.5px] text-white/55">{pinOn ? "Pede 4 números para entrar neste perfil" : "Opcional: sem senha, qualquer um da conta entra"}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-checked={pinOn}
              checked={pinOn}
              onChange={(e) => {
                setPinOn(e.target.checked);
                if (e.target.checked && !hadPin) setChanging(true);
              }}
              className="h-6 w-11 cursor-pointer appearance-none rounded-full bg-white/20 transition before:block before:h-5 before:w-5 before:translate-x-0.5 before:rounded-full before:bg-white before:transition checked:bg-[var(--ba)] checked:before:translate-x-[22px]"
            />
          </label>
          {pinOn && hadPin && !changing && (
            <button type="button" onClick={() => setChanging(true)} className="mt-3 text-sm text-[var(--ba-text)] hover:underline">Trocar a senha</button>
          )}
          {pinOn && changing && (
            <div className="mt-4 grid gap-2.5">
              <PinInput value={pin} onChange={setPinValue} placeholder={hadPin ? "Nova senha (4 números)" : "Senha (4 números)"} />
              <PinInput value={pin2} onChange={setPin2} placeholder="Repita a senha" />
            </div>
          )}
          {!pinOn && hadPin && <p className="mt-3 text-[13px] text-white/55">A senha será tirada ao salvar.</p>}
        </div>

        <button type="button" disabled={busy} onClick={() => void save()} className="mt-7 h-12 w-full rounded-full bg-[var(--ba)] text-[16px] font-semibold transition hover:bg-[var(--ba-hover)] disabled:opacity-50">
          {busy ? "Salvando…" : setup ? "Continuar" : profile ? "Salvar" : "Criar perfil"}
        </button>
        {!setup && profile && !profile.isMain && (
          askDelete ? (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-center">
              <p className="text-[14px]">Apagar o perfil <b>{profile.name}</b>? Os favoritos, completos e o histórico dele serão apagados. Os outros perfis não mudam.</p>
              <div className="mt-3 flex justify-center gap-3">
                <button type="button" onClick={() => setAskDelete(false)} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
                <button type="button" disabled={busy} onClick={() => void del()} className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-500">Apagar</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAskDelete(true)} className="mt-4 w-full py-2 text-[15px] text-red-300 hover:text-red-200">Apagar perfil</button>
          )
        )}
        {!setup && profile?.isMain && <p className="mt-4 text-center text-[13px] text-white/50">Este é o perfil principal da conta e não pode ser apagado.</p>}
      </div>
    </div>
  );
}
