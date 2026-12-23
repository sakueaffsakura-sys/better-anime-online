import { Link } from "@tanstack/react-router";
import { Check, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useFollow } from "@/lib/social";

/** Seguir / Seguindo / Seguir de volta. Tocar em "Seguindo" deixa de seguir. */
export function FollowButton({ id, iFollow, followsMe, small = false }: { id: string; iFollow: boolean; followsMe: boolean; small?: boolean }) {
  const { session } = useAuth();
  const follow = useFollow();
  if (session?.user.id === id) return null;
  const size = small ? "h-9 px-3.5 text-[13px]" : "h-11 px-5 text-[14.5px]";
  if (!session) {
    return (
      <Link to="/login" className={`inline-flex items-center gap-1.5 rounded-full bg-[var(--ba)] font-semibold hover:bg-[var(--ba-hover)] ${size}`}>
        <UserPlus className="h-4 w-4" /> Seguir
      </Link>
    );
  }
  const toggle = () =>
    follow.mutate(
      { id, follow: !iFollow },
      { onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível agora.") },
    );
  return iFollow ? (
    <button type="button" disabled={follow.isPending} onClick={toggle} title="Deixar de seguir" className={`group inline-flex items-center gap-1.5 rounded-full bg-white/10 font-semibold ring-1 ring-white/15 hover:bg-red-600/80 disabled:opacity-60 ${size}`}>
      <Check className="h-4 w-4 group-hover:hidden" />
      <span className="group-hover:hidden">{followsMe ? "Amigos" : "Seguindo"}</span>
      <span className="hidden group-hover:inline">Deixar de seguir</span>
    </button>
  ) : (
    <button type="button" disabled={follow.isPending} onClick={toggle} className={`inline-flex items-center gap-1.5 rounded-full bg-[var(--ba)] font-semibold hover:bg-[var(--ba-hover)] disabled:opacity-60 ${size}`}>
      <UserPlus className="h-4 w-4" /> {followsMe ? "Seguir de volta" : "Seguir"}
    </button>
  );
}
