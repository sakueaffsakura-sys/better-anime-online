import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { releasesQuery, titleOf } from "@/lib/api";

const DAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

// Calendário como o clássico: barra azul que abre, dias na coluna da esquerda e a lista do dia à direita.
export function ReleaseCalendar() {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(0);
  const { data, isLoading } = useQuery({ ...releasesQuery(), enabled: open });

  useEffect(() => setDay(new Date().getDay()), []);

  const list = (data ?? [])
    .filter((a) => a.next_air?.date && new Date(`${a.next_air.date}T12:00:00`).getDay() === day)
    .toSorted((a, b) => (a.next_air?.time ?? "").localeCompare(b.next_air?.time ?? ""));

  return (
    <section className="my-6">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative w-full rounded-[4px] bg-primary px-12 py-2.5 text-center text-[17px] text-primary-foreground hover:bg-primary/90"
      >
        Calendário de lançamentos
        <ArrowDown className={`absolute right-5 top-3 h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-3 flex gap-4 rounded-md bg-card p-3">
          <div role="tablist" aria-label="Dias da semana" className="flex shrink-0 flex-col gap-1">
            {DAYS.map((d, i) => (
              <button
                key={d}
                role="tab"
                aria-selected={day === i}
                onClick={() => setDay(i)}
                className={`rounded-md px-4 py-2 text-sm font-bold ${day === i ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
              >
                {d}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="min-w-0 flex-1">
            {isLoading && <p className="p-4 text-sm text-muted-foreground">Carregando...</p>}
            {!isLoading && list.length === 0 && <p className="p-4 text-sm text-muted-foreground">Nenhum lançamento neste dia.</p>}
            <ul>
              {list.map((a) => (
                <li key={a.id} className="flex items-center gap-4 border-b border-border py-3 last:border-0">
                  <p className="w-20 shrink-0 text-xs text-muted-foreground">
                    Aprox.<br />
                    <span className="text-sm font-semibold text-foreground">{a.next_air?.time?.slice(0, 5) ?? "--:--"}</span> (BR)
                  </p>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{titleOf(a.titles)}</p>
                    <span className="text-xs text-gold">{a.next_air?.is_new_season ? "Nova temporada" : "Episódio Novo"}</span>
                  </div>
                  <Link
                    to="/anime/$id"
                    params={{ id: a.id }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
                  >
                    <Play className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Assistir</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
