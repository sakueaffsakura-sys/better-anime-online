import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { releasesQuery, titleOf } from "@/lib/api";

const DAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

// Calendário como o clássico: barra azul; aberto, os dias ficam numa coluna à esquerda
// e cada lançamento numa linha com horário, divisória, título e botão Assistir.
export function ReleaseCalendar() {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(0);
  const { data, isLoading } = useQuery({ ...releasesQuery(), enabled: open });

  useEffect(() => setDay(new Date().getDay()), []);

  const list = (data ?? [])
    .filter((a) => a.next_air?.date && new Date(`${a.next_air.date}T12:00:00`).getDay() === day)
    .toSorted((a, b) => (a.next_air?.time ?? "").localeCompare(b.next_air?.time ?? ""));

  const Arrow = open ? ArrowUp : ArrowDown;

  return (
    <section className="my-6 overflow-hidden rounded-[4px]">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative w-full bg-[var(--ba-bar)] px-12 py-[11px] text-center text-[15px] text-white hover:brightness-110"
      >
        Calendário de lançamentos
        <Arrow className="absolute right-4 top-3 h-[18px] w-[18px]" strokeWidth={2.5} />
      </button>
      {open && (
        <div className="flex bg-[#22232b]">
          <div role="tablist" aria-label="Dias da semana" className="flex w-[110px] shrink-0 flex-col sm:w-[228px]">
            {DAYS.map((d, i) => (
              <button
                key={d}
                role="tab"
                aria-selected={day === i}
                onClick={() => setDay(i)}
                className={`h-[42px] border-b border-white/5 px-3 text-left text-[15px] ${day === i ? "bg-[var(--ba-bar)] text-white" : "bg-[#1c1d24] text-white/85 hover:bg-[#2a2b34]"}`}
              >
                {d}
              </button>
            ))}
            <div className="flex-1 bg-[#1c1d24]" />
          </div>
          <div role="tabpanel" className="min-w-0 flex-1">
            {isLoading && <p className="p-5 text-sm text-white/60">Carregando...</p>}
            {!isLoading && list.length === 0 && <p className="p-5 text-sm text-white/60">Nenhum lançamento neste dia.</p>}
            <ul>
              {list.map((a) => (
                <li key={a.id} className="flex min-h-[89px] items-center border-b border-white/10 px-4 py-3 last:border-0 sm:px-5">
                  <p className="w-[86px] shrink-0 text-[15px] text-white/90 sm:w-auto sm:pr-4">
                    Aprox. {a.next_air?.time?.slice(0, 5) ?? "--:--"} (BR)
                  </p>
                  <div className="mx-3 hidden h-6 w-px bg-white/30 sm:block" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] text-white">{titleOf(a.titles)}</p>
                    <span className="text-[13px] text-white/55">{a.next_air?.is_new_season ? "Nova Temporada" : "Episódio Novo"}</span>
                  </div>
                  <Link
                    to="/anime/$id"
                    params={{ id: a.id }}
                    className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-[3px] bg-[var(--ba-bar)] px-3 py-2 text-[15px] text-white hover:brightness-110"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Assistir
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
