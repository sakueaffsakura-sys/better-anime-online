const dots = (n: number, min: number, max: number) => "•".repeat(Math.min(Math.max(n, min), max));

/** Privacidade: o e-mail nunca aparece inteiro na tela (de••••••@g••••.com). */
export function maskEmail(email: string | null | undefined): string {
  const e = (email ?? "").trim();
  const at = e.indexOf("@");
  if (at <= 0) return e ? e.slice(0, 1) + dots(e.length - 1, 3, 10) : "";
  const user = e.slice(0, at);
  const domain = e.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : "";
  const keep = user.length > 4 ? 2 : 1;
  return `${user.slice(0, keep)}${dots(user.length - keep, 3, 10)}@${host.slice(0, 1)}${dots(host.length - 1, 3, 8)}${tld}`;
}
