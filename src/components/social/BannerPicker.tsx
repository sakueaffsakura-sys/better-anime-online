import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ImageIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { BannerMedia, isVideoBanner } from "./BannerMedia";

const bannersQuery = {
  queryKey: ["banners"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    const { data, error } = await supabase().from("profile_banners").select("url").eq("active", true).order("position").order("id");
    if (error) throw error;
    return z.array(z.object({ url: z.string() })).parse(data ?? []).map((b) => b.url).filter((u) => u.startsWith("https://"));
  },
};

function Art({ url, className = "" }: { url: string; className?: string }) {
  if (url && isVideoBanner(url)) return <video src={url} autoPlay loop muted playsInline preload="metadata" className={`h-full w-full object-cover ${className}`} />;
  return url ? (
    <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className={`h-full w-full bg-[linear-gradient(120deg,var(--ba),#1b1c24)] ${className}`} />
  );
}

/** Capa do perfil (banner da galeria do painel) com o botão para trocar. */
export function ProfileBanner({ url }: { url: string }) {
  const { session } = useAuth();
  const uid = session?.user.id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(url);
  const [saving, setSaving] = useState(false);
  const list = useQuery({ ...bannersQuery, enabled: open });

  const save = async () => {
    if (!uid) return;
    setSaving(true);
    const { error } = await supabase().from("profiles").update({ banner_url: chosen }).eq("id", uid);
    setSaving(false);
    if (error) { toast.error(error.message.includes("galeria") ? "Esse banner não está mais disponível." : "Não foi possível salvar. Tente de novo."); return; }
    toast.success(chosen ? "Banner atualizado" : "Capa padrão de volta");
    setOpen(false);
    await qc.invalidateQueries({ queryKey: ["profile", uid] });
    await qc.invalidateQueries({ queryKey: ["user-card", uid] });
  };

  return (
    <>
      <div className="relative w-full">
        {url ? <BannerMedia url={url} maxH={300} /> : <div className="aspect-[3/1] w-full"><Art url="" /></div>}
        <button
          type="button"
          onClick={() => { setChosen(url); setOpen(true); }}
          className="absolute right-2 top-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-black/55 px-3 text-[13px] font-medium text-white ring-1 ring-white/25 hover:bg-black/75"
        >
          <ImageIcon className="h-4 w-4" /> Banner
        </button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg border-[var(--line)] bg-[var(--surface-2)] text-white">
          <DialogHeader>
            <DialogTitle>Escolha seu banner</DialogTitle>
            <DialogDescription className="text-white/60">Ele aparece na capa do seu perfil para todos.</DialogDescription>
          </DialogHeader>
          <div className="aspect-[3/1] w-full overflow-hidden rounded-xl"><Art url={chosen} /></div>
          <div className="-mx-1 grid max-h-[40vh] grid-cols-2 gap-2.5 overflow-y-auto px-1 py-1">
            {["", ...(list.data ?? [])].map((u) => (
              <button
                key={u || "padrao"}
                type="button"
                onClick={() => setChosen(u)}
                aria-label={u ? "Banner" : "Capa padrão"}
                className={`relative aspect-[3/1] overflow-hidden rounded-lg ring-2 ${u === chosen ? "ring-[var(--ba-hover)]" : "ring-transparent hover:ring-white/30"}`}
              >
                <Art url={u} />
                {!u && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[11px]">Capa padrão</span>}
                {u === chosen && <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-[var(--ba-hover)]"><Check className="h-3.5 w-3.5" /></span>}
              </button>
            ))}
          </div>
          {list.isPending && <p className="text-center text-sm text-white/50">Carregando banners…</p>}
          {list.data?.length === 0 && <p className="text-center text-sm text-white/55">Ainda não há banners disponíveis.</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
            <button type="button" disabled={saving || chosen === url} onClick={() => void save()} className="rounded-full bg-[var(--ba)] px-5 py-2 text-sm font-semibold hover:bg-[var(--ba-hover)] disabled:opacity-50">
              {saving ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
