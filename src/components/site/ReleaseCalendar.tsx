import { tmdb } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { releasesQuery, titleOf } from "@/lib/api";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Calendário da semana: abas dos dias e, em cada dia, o horário aproximado de cada episódio novo.
// Os dados só são pedidos quando o calendário aparece na tela.
export function ReleaseCalendar() {
  const [ref, visible] = useInView<HTMLDivElement>();
  const [day, setDay] = useState(0);
  const [today, setToday] = useState(-1);
  const { data, isLoading, isError, refetch, isFetching } = useQuery({ ...releasesQuery(), enabled: visible, retry: 1 });

  useEffect(() => {
    const d = new Date().getDay();
    setDay(d);
    setToday(d);
  }, []);

  const list = (data ?? [])
    .filter((a) => a.next_air?.date && new Date(`${a.next_air.date}T12:00:00`).getDay() === day)
    .toSorted((a, b) => (a.next_air?.time ?? "").localeCompare(b.next_air?.time ?? ""));

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] shadow-[0_10px_40px_rgba(0,0,0,0.25)] backdrop-blur-sm">
      <div role="tablist" aria-label="Dias da semana" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-white/[0.07] p-2 sm:px-3">
        {DAYS.map((d, i) => (
          <button
            key={d}
            role="tab"
            aria-selected={day === i}
            onClick={() => setDay(i)}
            className={`shrink-0 rounded-full px-4 py-2 text-[14.5px] font-medium transition ${day === i ? "bg-[var(--ba-hover)] text-white shadow-[0_4px_16px_rgba(0,0,0,0.35)]" : "text-white/75 hover:bg-white/5 hover:text-white"}`}
          >
            {d}
            {i === today && <span className="ml-1.5 text-[11px] opacity-80">hoje</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="p-2 sm:p-3">
        {(isLoading || !visible) && <p className="p-4 text-sm text-white/60">Carregando...</p>}
        {visible && isError && !isLoading && (
          <p className="flex flex-wrap items-center gap-3 p-4 text-sm text-white/60">
            O calendário não respondeu agora.
            <button type="button" onClick={() => void refetch()} disabled={isFetching} className="rounded-full bg-[var(--ba)] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:brightness-110 disabled:opacity-50">
              {isFetching ? "Tentando..." : "Tentar de novo"}
            </button>
          </p>
        )}
        {visible && !isLoading && !isError && list.length === 0 && <p className="p-4 text-sm text-white/60">Nenhum lançamento neste dia.</p>}
        <ul className="grid gap-x-6 gap-y-1 md:grid-cols-2">
          {list.map((a) => (
            <li key={a.id}>
              <Link to="/anime/$id" params={{ id: a.id }} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/5">
                {a.poster_src ? (
                  <img src={tmdb(a.poster_src, "w185")} alt="" loading="lazy" decoding="async" className="h-[72px] w-12 shrink-0 rounded-md object-cover" />
                ) : (
                  <span className="h-[72px] w-12 shrink-0 rounded-md bg-white/5" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-white">{titleOf(a.titles)}</span>
                  <span className="text-[12.5px] text-[var(--dim)]">{a.next_air?.is_new_season ? "Nova temporada" : "Episódio novo"}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--ba-soft)] px-2.5 py-1 text-[12.5px] font-medium text-[var(--ba-text)]">
                  <Clock className="h-3.5 w-3.5" /> {a.next_air?.time?.slice(0, 5) ?? "--:--"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
