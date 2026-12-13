import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="flex flex-col leading-[0.85] font-black tracking-tight select-none" aria-label="Better Anime - início">
      <span className="text-lg text-foreground">BETTER</span>
      <span className="text-2xl text-foreground">
        <span className="text-primary">A</span>NIME
      </span>
    </Link>
  );
}
