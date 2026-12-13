import { useState } from "react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Option = { value: string; label: string };

// Seletor no estilo do clássico: botão escuro com seta e lista com campo de busca no topo.
export function Picker({
  placeholder,
  options,
  value,
  onChange,
  searchable = true,
}: {
  placeholder: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="flex h-9 w-full items-center justify-between rounded-[4px] bg-[#282730] px-3 py-1.5 text-left text-base text-white outline-hidden">
        <span className="truncate">{current && value ? current.label : placeholder}</span>
        <span aria-hidden="true" className="ml-2 h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-white" />
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[60vh] w-[var(--radix-popover-trigger-width)] min-w-40 border-0 bg-[#282730] p-2 text-white">
        <Command className="bg-transparent text-white">
          {searchable && <CommandInput placeholder="" className="h-9 rounded-[4px] bg-[#403f49] text-white" />}
          <CommandList className="mt-1 max-h-60">
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandItem
              value="todos"
              onSelect={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-base text-white data-[selected=true]:bg-[#403f49] data-[selected=true]:text-white"
            >
              Todos
            </CommandItem>
            {options.map((o) => (
              <CommandItem
                key={o.value}
                value={o.label}
                onSelect={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`text-base data-[selected=true]:bg-[#403f49] data-[selected=true]:text-white ${o.value === value ? "bg-white !text-black" : "text-white"}`}
              >
                {o.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
