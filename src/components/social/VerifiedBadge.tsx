import { BadgeCheck } from "lucide-react";

/** Selo azul de conta verificada (marcado pelo admin no painel). Aparece na sala, nos comentários e no perfil. */
export function VerifiedBadge({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <span title="Conta verificada" className={`inline-flex shrink-0 align-[-0.15em] ${className}`}>
      <BadgeCheck aria-label="Conta verificada" role="img" width={size} height={size} className="fill-[#1d9bf0] text-white" strokeWidth={2.4} />
    </span>
  );
}

/** Nome da conta com o selo, quando verificada. */
export function UserName({ name, verified, size = 16, className = "" }: { name: string; verified: boolean; size?: number; className?: string }) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-1 ${className}`}>
      <span className="truncate">{name}</span>
      {verified && <VerifiedBadge size={size} />}
    </span>
  );
}
