import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronDown } from "lucide-react";
import { useState } from "react";
import { releasesQuery, titleOf } from "@/lib/api";

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function ReleaseCalendar() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useQuery({ ...releasesQuery(), enabled: open });
  const byDay = DAYS.map((_, d) =>
    (data ?? [])
      .filter((a) => a.next_air?.date && new Date(`${a.next_air.date}T12:00:00`).getDay() === d)
      .toSorted((a, b) => (a.next_air?.time ?? "").localeCompare(b.next_air?.time ?? "")),
  );
  return (
    <section className="my-8">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-md bg-primary px-5 py-3 font-bold text-primary-foreground"
      >
        <span className="flex items-center gap-2"><CalendarDays className="h-5 w-5" /> Calendário de lançamentos</span>
        <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-2 grid gap-2 rounded-md bg-card p-3 sm:grid-cols-2 lg:grid-cols-7">
          {isLoading && <p className="p-4 text-sm text-muted-foreground">Carregando...</p>}
          {!isLoading &&
            DAYS.map((day, d) => (
              <div key={day} className="min-w-0 rounded-md bg-background p-2">
                <h4 className="mb-2 text-center text-sm font-bold">{day}</h4>
                <ul className="space-y-2">
                  {(byDay[d] ?? []).map((a) => (
                    <li key={a.id}>
                      <Link to="/anime/$id" params={{ id: String(a.id) }} className="flex gap-2 rounded p-1 hover:bg-accent">
                        {a.poster_src && <img src={a.poster_src} alt="" loading="lazy" className="h-12 w-8 shrink-0 rounded object-cover" />}
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-xs font-medium">{titleOf(a.titles)}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {a.next_air?.time?.slice(0, 5)} {a.next_air?.is_new_season ? "• Nova temporada" : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {(byDay[d] ?? []).length === 0 && <li className="text-center text-xs text-muted-foreground">—</li>}
                </ul>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
